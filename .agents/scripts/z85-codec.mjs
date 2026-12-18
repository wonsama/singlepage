import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

// 현재 .mjs 파일이 위치한 디렉토리 경로 계산
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Z85 표준 문자셋 (85개)
const Z85_CHARS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#";
const DECODER_MAP = new Int8Array(128).fill(-1);
for (let i = 0; i < Z85_CHARS.length; i++) {
    DECODER_MAP[Z85_CHARS.charCodeAt(i)] = i;
}

// --- Z85 인코딩 / 디코딩 ---
function encodeZ85(buffer) {
    // 4바이트 배수 패딩 추가 (0x00)
    const remainder = buffer.length % 4;
    const padded = remainder === 0
        ? buffer
        : Buffer.concat([buffer, Buffer.alloc(4 - remainder)]);

    const result = new Array((padded.length / 4) * 5);
    let outIdx = 0;

    for (let i = 0; i < padded.length; i += 4) {
        let value = padded.readUInt32BE(i);
        for (let j = 4; j >= 0; j--) {
            result[outIdx + j] = Z85_CHARS[value % 85];
            value = Math.floor(value / 85);
        }
        outIdx += 5;
    }
    return result.join('');
}

function decodeZ85(z85Str) {
    const cleanStr = z85Str.trim();
    if (cleanStr.length % 5 !== 0) {
        throw new Error("Z85 문자열의 길이는 반드시 5의 배수여야 합니다.");
    }

    const decoded = Buffer.alloc((cleanStr.length / 5) * 4);
    let outIdx = 0;

    for (let i = 0; i < cleanStr.length; i += 5) {
        let value = 0;
        for (let j = 0; j < 5; j++) {
            const code = cleanStr.charCodeAt(i + j);
            if (code >= 128 || DECODER_MAP[code] === -1) {
                throw new Error(`유효하지 않은 Z85 문자 포함: ${cleanStr[i + j]}`);
            }
            value = value * 85 + DECODER_MAP[code];
        }
        decoded.writeUInt32BE(value >>> 0, outIdx);
        outIdx += 4;
    }
    return decoded;
}

// --- 외부 라이브러리 없는 경량 ZIP 아카이버 (Java ZipInputStream 호환) ---
function createZipBuffer(files) {
    const localHeaders = [];
    const centralHeaders = [];
    let offset = 0;

    for (const { name, data } of files) {
        const nameBuf = Buffer.from(name, 'utf8');
        const crc = zlib.crc32(data);

        // Local File Header (30 bytes + name)
        const localHeader = Buffer.alloc(30 + nameBuf.length);
        localHeader.writeUInt32LE(0x04034b50, 0); // Signature
        localHeader.writeUInt16LE(20, 4);         // Version needed (2.0)
        localHeader.writeUInt16LE(0x0800, 6);     // General purpose bit flag (UTF-8)
        localHeader.writeUInt16LE(0, 8);          // Compression method (0 = STORED, Gzip이 전체 압축 담당)
        localHeader.writeUInt32LE(crc, 14);       // CRC-32
        localHeader.writeUInt32LE(data.length, 18); // Compressed size
        localHeader.writeUInt32LE(data.length, 22); // Uncompressed size
        localHeader.writeUInt16LE(nameBuf.length, 26);
        nameBuf.copy(localHeader, 30);

        localHeaders.push(localHeader, data);

        // Central Directory Header (46 bytes + name)
        const centralHeader = Buffer.alloc(46 + nameBuf.length);
        centralHeader.writeUInt32LE(0x02014b50, 0); // Signature
        centralHeader.writeUInt16LE(20, 4);         // Version made by
        centralHeader.writeUInt16LE(20, 6);         // Version needed
        centralHeader.writeUInt16LE(0x0800, 8);     // UTF-8 flag
        centralHeader.writeUInt16LE(0, 10);         // Compression method (STORED)
        centralHeader.writeUInt32LE(crc, 16);
        centralHeader.writeUInt32LE(data.length, 20);
        centralHeader.writeUInt32LE(data.length, 24);
        centralHeader.writeUInt16LE(nameBuf.length, 28);
        centralHeader.writeUInt32LE(offset, 42);    // Relative offset of local header
        nameBuf.copy(centralHeader, 46);

        centralHeaders.push(centralHeader);
        offset += localHeader.length + data.length;
    }

    const centralDirBuffer = Buffer.concat(centralHeaders);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0); // End of central directory signature
    eocd.writeUInt16LE(files.length, 8);
    eocd.writeUInt16LE(files.length, 10);
    eocd.writeUInt32LE(centralDirBuffer.length, 12);
    eocd.writeUInt32LE(offset, 16);

    return Buffer.concat([...localHeaders, centralDirBuffer, eocd]);
}

function extractZipBuffer(zipBuf) {
    // End of Central Directory (EOCD) 찾기
    let eocdOffset = -1;
    for (let i = zipBuf.length - 22; i >= 0; i--) {
        if (zipBuf.readUInt32LE(i) === 0x06054b50) {
            eocdOffset = i;
            break;
        }
    }
    if (eocdOffset === -1) throw new Error("유효한 ZIP 형식이 아닙니다.");

    const totalEntries = zipBuf.readUInt16LE(eocdOffset + 10);
    let cdOffset = zipBuf.readUInt32LE(eocdOffset + 16);
    const extractedFiles = [];

    for (let i = 0; i < totalEntries; i++) {
        if (zipBuf.readUInt32LE(cdOffset) !== 0x02014b50) break;

        const method = zipBuf.readUInt16LE(cdOffset + 10);
        const compSize = zipBuf.readUInt32LE(cdOffset + 20);
        const nameLen = zipBuf.readUInt16LE(cdOffset + 28);
        const extraLen = zipBuf.readUInt16LE(cdOffset + 30);
        const commentLen = zipBuf.readUInt16LE(cdOffset + 32);
        const localHeaderOffset = zipBuf.readUInt32LE(cdOffset + 42);

        const fileName = zipBuf.toString('utf8', cdOffset + 46, cdOffset + 46 + nameLen);

        // Local Header에서 실제 데이터 시작 위치 계산
        const localNameLen = zipBuf.readUInt16LE(localHeaderOffset + 26);
        const localExtraLen = zipBuf.readUInt16LE(localHeaderOffset + 28);
        const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
        const rawData = zipBuf.subarray(dataStart, dataStart + compSize);

        let fileData;
        if (method === 0) {
            fileData = rawData; // STORED
        } else if (method === 8) {
            fileData = zlib.inflateRawSync(rawData); // DEFLATE (Java ZipOutputStream 기본값 호환)
        } else {
            throw new Error(`지원하지 않는 ZIP 압축 방식입니다 (method: ${method})`);
        }

        extractedFiles.push({ name: fileName, data: fileData });
        cdOffset += 46 + nameLen + extraLen + commentLen;
    }

    return extractedFiles;
}

// --- 핵심 실행 로직 ---
async function compressAndEncode(config) {
    if (!Array.isArray(config.inputFiles) || config.inputFiles.length === 0) {
        throw new Error("config.json의 'inputFiles'에 압축할 파일 경로를 1개 이상 지정해야 합니다.");
    }

    const files = [];
    for (const relPath of config.inputFiles) {
        const absPath = path.resolve(__dirname, relPath);
        const stat = await fs.stat(absPath);
        if (!stat.isFile()) {
            throw new Error(`파일이 존재하지 않거나 디렉토리입니다: ${absPath}`);
        }
        const data = await fs.readFile(absPath);
        files.push({ name: path.basename(absPath), data });
    }

    // 1. 여러 파일을 ZIP 버퍼로 묶기 -> 2. Gzip 압축 -> 3. Z85 인코딩
    const zipBuffer = createZipBuffer(files);
    const gzipBuffer = zlib.gzipSync(zipBuffer);
    const z85Text = encodeZ85(gzipBuffer);

    // 결과 파일 저장
    const outZ85Path = path.resolve(__dirname, config.z85FilePath);
    await fs.mkdir(path.dirname(outZ85Path), { recursive: true });
    await fs.writeFile(outZ85Path, z85Text, 'utf8');

    console.log(`✅ [압축 완료] 대상 파일 ${files.length}개 -> ${outZ85Path} (문자 길이: ${z85Text.length})`);
}

async function decodeAndDecompress(config) {
    const inZ85Path = path.resolve(__dirname, config.z85FilePath);
    const outDir = path.resolve(__dirname, config.outputDir);

    await fs.rm(outDir, { recursive: true, force: true });

    const z85Text = await fs.readFile(inZ85Path, 'utf8');

    // 1. Z85 디코딩 -> 2. Gzip 해제 -> 3. ZIP 내부 파일 추출
    const gzipBuffer = decodeZ85(z85Text);
    const zipBuffer = zlib.gunzipSync(gzipBuffer);
    const files = extractZipBuffer(zipBuffer);

    await fs.mkdir(outDir, { recursive: true });

    for (const file of files) {
        // Zip Slip 경로 이탈 방지
        const targetPath = path.resolve(outDir, file.name);
        if (!targetPath.startsWith(outDir)) {
            throw new Error(`잘못된 파일 경로가 포함되어 있습니다: ${file.name}`);
        }
        await fs.mkdir(path.dirname(targetPath), { recursive: true });
        await fs.writeFile(targetPath, file.data);
        console.log(`   └─ 복원됨: ${targetPath}`);
    }

    console.log(`✅ [해제 완료] 총 ${files.length}개 파일 복원 완료 (${outDir})`);
}

// --- 엔트리포인트 ---
async function main() {
    try {
        // 터미널 인자로 다른 설정 파일명을 주지 않으면 동일 폴더의 config.json 사용
        const configFileName = process.argv[2] || 'z85-codec.config.json';
        const configPath = path.resolve(__dirname, configFileName);
        console.log(configPath);

        const rawConfig = await fs.readFile(configPath, 'utf8');
        const config = JSON.parse(rawConfig);

        if (config.mode === 'compress') {
            await compressAndEncode(config);
        } else if (config.mode === 'decompress') {
            await decodeAndDecompress(config);
        } else {
            throw new Error(`지원하지 않는 mode입니다: '${config.mode}' ('compress' 또는 'decompress' 사용)`);
        }
    } catch (err) {
        console.error(`❌ 오류 발생: ${err.message}`);
        process.exit(1);
    }
}

main();
