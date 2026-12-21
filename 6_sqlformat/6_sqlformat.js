        const { $, escapeHtml, parseTsv, showToast, copyText, downloadText, loadJson, saveJson, initTheme, bindInspectorToggle, bindConfirmReset, bindFileOpen } = SPCommon;
        /*
         * Embedded SQL Formatter Engine (Oracle PL/SQL dialect only)
         * Source: sql-formatter v15.10.1 (github.com/sql-formatter-org/sql-formatter)
         * License: MIT License (tree-shaken to core + plsql dialect only)
         */
        var __SQLF=(()=>{var Ze=Object.create;var Q=Object.defineProperty;var Je=Object.getOwnPropertyDescriptor;var et=Object.getOwnPropertyNames;var tt=Object.getPrototypeOf,st=Object.prototype.hasOwnProperty;var rt=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(s){throw e=0,s}},it=(t,e)=>{for(var s in e)Q(t,s,{get:e[s],enumerable:!0})},Ie=(t,e,s,r)=>{if(e&&typeof e=="object"||typeof e=="function")for(let E of et(e))!st.call(t,E)&&E!==s&&Q(t,E,{get:()=>e[E],enumerable:!(r=Je(e,E))||r.enumerable});return t};var at=(t,e,s)=>(s=t!=null?Ze(tt(t)):{},Ie(e||!t||!t.__esModule?Q(s,"default",{value:t,enumerable:!0}):s,t)),nt=t=>Ie(Q({},"__esModule",{value:!0}),t);var Ye=rt((We,re)=>{(function(t,e){typeof re=="object"&&re.exports?re.exports=e():t.nearley=e()})(We,function(){function t(n,o,l){return this.id=++t.highestId,this.name=n,this.symbols=o,this.postprocess=l,this}t.highestId=0,t.prototype.toString=function(n){var o=typeof n>"u"?this.symbols.map(d).join(" "):this.symbols.slice(0,n).map(d).join(" ")+" \u25CF "+this.symbols.slice(n).map(d).join(" ");return this.name+" \u2192 "+o};function e(n,o,l,p){this.rule=n,this.dot=o,this.reference=l,this.data=[],this.wantedBy=p,this.isComplete=this.dot===n.symbols.length}e.prototype.toString=function(){return"{"+this.rule.toString(this.dot)+"}, from: "+(this.reference||0)},e.prototype.nextState=function(n){var o=new e(this.rule,this.dot+1,this.reference,this.wantedBy);return o.left=this,o.right=n,o.isComplete&&(o.data=o.build(),o.right=void 0),o},e.prototype.build=function(){var n=[],o=this;do n.push(o.right.data),o=o.left;while(o.left);return n.reverse(),n},e.prototype.finish=function(){this.rule.postprocess&&(this.data=this.rule.postprocess(this.data,this.reference,h.fail))};function s(n,o){this.grammar=n,this.index=o,this.states=[],this.wants={},this.scannable=[],this.completed={}}s.prototype.process=function(n){for(var o=this.states,l=this.wants,p=this.completed,R=0;R<o.length;R++){var u=o[R];if(u.isComplete){if(u.finish(),u.data!==h.fail){for(var _=u.wantedBy,T=_.length;T--;){var O=_[T];this.complete(O,u)}if(u.reference===this.index){var N=u.rule.name;(this.completed[N]=this.completed[N]||[]).push(u)}}}else{var N=u.rule.symbols[u.dot];if(typeof N!="string"){this.scannable.push(u);continue}if(l[N]){if(l[N].push(u),p.hasOwnProperty(N))for(var x=p[N],T=0;T<x.length;T++){var H=x[T];this.complete(u,H)}}else l[N]=[u],this.predict(N)}}},s.prototype.predict=function(n){for(var o=this.grammar.byName[n]||[],l=0;l<o.length;l++){var p=o[l],R=this.wants[n],u=new e(p,0,this.index,R);this.states.push(u)}},s.prototype.complete=function(n,o){var l=n.nextState(o);this.states.push(l)};function r(n,o){this.rules=n,this.start=o||this.rules[0].name;var l=this.byName={};this.rules.forEach(function(p){l.hasOwnProperty(p.name)||(l[p.name]=[]),l[p.name].push(p)})}r.fromCompiled=function(p,o){var l=p.Lexer;p.ParserStart&&(o=p.ParserStart,p=p.ParserRules);var p=p.map(function(u){return new t(u.name,u.symbols,u.postprocess)}),R=new r(p,o);return R.lexer=l,R};function E(){this.reset("")}E.prototype.reset=function(n,o){this.buffer=n,this.index=0,this.line=o?o.line:1,this.lastLineBreak=o?-o.col:0},E.prototype.next=function(){if(this.index<this.buffer.length){var n=this.buffer[this.index++];return n===`
`&&(this.line+=1,this.lastLineBreak=this.index),{value:n}}},E.prototype.save=function(){return{line:this.line,col:this.index-this.lastLineBreak}},E.prototype.formatError=function(n,o){var l=this.buffer;if(typeof l=="string"){var p=l.split(`
`).slice(Math.max(0,this.line-5),this.line),R=l.indexOf(`
`,this.index);R===-1&&(R=l.length);var u=this.index-this.lastLineBreak,_=String(this.line).length;return o+=" at line "+this.line+" col "+u+`:

`,o+=p.map(function(O,N){return T(this.line-p.length+N+1,_)+" "+O},this).join(`
`),o+=`
`+T("",_+u)+`^
`,o}else return o+" at index "+(this.index-1);function T(O,N){var x=String(O);return Array(N-x.length+1).join(" ")+x}};function h(n,o,l){if(n instanceof r)var p=n,l=o;else var p=r.fromCompiled(n,o);this.grammar=p,this.options={keepHistory:!1,lexer:p.lexer||new E};for(var R in l||{})this.options[R]=l[R];this.lexer=this.options.lexer,this.lexerState=void 0;var u=new s(p,0),_=this.table=[u];u.wants[p.start]=[],u.predict(p.start),u.process(),this.current=0}h.fail={},h.prototype.feed=function(n){var o=this.lexer;o.reset(n,this.lexerState);for(var l;;){try{if(l=o.next(),!l)break}catch(fe){var _=new s(this.grammar,this.current+1);this.table.push(_);var p=new Error(this.reportLexerError(fe));throw p.offset=this.current,p.token=fe.token,p}var R=this.table[this.current];this.options.keepHistory||delete this.table[this.current-1];var u=this.current+1,_=new s(this.grammar,u);this.table.push(_);for(var T=l.text!==void 0?l.text:l.value,O=o.constructor===E?l.value:l,N=R.scannable,x=N.length;x--;){var H=N[x],K=H.rule.symbols[H.dot];if(K.test?K.test(O):K.type?K.type===l.type:K.literal===T){var ze=H.nextState({data:O,token:l,isToken:!0,reference:u-1});_.states.push(ze)}}if(_.process(),_.states.length===0){var p=new Error(this.reportError(l));throw p.offset=this.current,p.token=l,p}this.options.keepHistory&&(R.lexerState=o.save()),this.current++}return R&&(this.lexerState=o.save()),this.results=this.finish(),this},h.prototype.reportLexerError=function(n){var o,l,p=n.token;return p?(o="input "+JSON.stringify(p.text[0])+" (lexer error)",l=this.lexer.formatError(p,"Syntax error")):(o="input (lexer error)",l=n.message),this.reportErrorCommon(l,o)},h.prototype.reportError=function(n){var o=(n.type?n.type+" token: ":"")+JSON.stringify(n.value!==void 0?n.value:n),l=this.lexer.formatError(n,"Syntax error");return this.reportErrorCommon(l,o)},h.prototype.reportErrorCommon=function(n,o){var l=[];l.push(n);var p=this.table.length-2,R=this.table[p],u=R.states.filter(function(T){var O=T.rule.symbols[T.dot];return O&&typeof O!="string"});if(u.length===0)l.push("Unexpected "+o+`. I did not expect any more input. Here is the state of my parse table:
`),this.displayStateStack(R.states,l);else{l.push("Unexpected "+o+`. Instead, I was expecting to see one of the following:
`);var _=u.map(function(T){return this.buildFirstStateStack(T,[])||[T]},this);_.forEach(function(T){var O=T[0],N=O.rule.symbols[O.dot],x=this.getSymbolDisplay(N);l.push("A "+x+" based on:"),this.displayStateStack(T,l)},this)}return l.push(""),l.join(`
`)},h.prototype.displayStateStack=function(n,o){for(var l,p=0,R=0;R<n.length;R++){var u=n[R],_=u.rule.toString(u.dot);_===l?p++:(p>0&&o.push("    ^ "+p+" more lines identical to this"),p=0,o.push("    "+_)),l=_}},h.prototype.getSymbolDisplay=function(n){return A(n)},h.prototype.buildFirstStateStack=function(n,o){if(o.indexOf(n)!==-1)return null;if(n.wantedBy.length===0)return[n];var l=n.wantedBy[0],p=[n].concat(o),R=this.buildFirstStateStack(l,p);return R===null?null:[n].concat(R)},h.prototype.save=function(){var n=this.table[this.current];return n.lexerState=this.lexerState,n},h.prototype.restore=function(n){var o=n.index;this.current=o,this.table[o]=n,this.table.splice(o+1),this.lexerState=n.lexerState,this.results=this.finish()},h.prototype.rewind=function(n){if(!this.options.keepHistory)throw new Error("set option `keepHistory` to enable rewinding");this.restore(this.table[n])},h.prototype.finish=function(){var n=[],o=this.grammar.start,l=this.table[this.table.length-1];return l.states.forEach(function(p){p.rule.name===o&&p.dot===p.rule.symbols.length&&p.reference===0&&p.data!==h.fail&&n.push(p)}),n.map(function(p){return p.data})};function A(n){var o=typeof n;if(o==="string")return n;if(o==="object"){if(n.literal)return JSON.stringify(n.literal);if(n instanceof RegExp)return"character matching "+n;if(n.type)return n.type+" token";if(n.test)return"token matching "+String(n.test);throw new Error("Unknown symbol type: "+n)}}function d(n){var o=typeof n;if(o==="string")return n;if(o==="object"){if(n.literal)return JSON.stringify(n.literal);if(n instanceof RegExp)return n.toString();if(n.type)return"%"+n.type;if(n.test)return"<"+String(n.test)+">";throw new Error("Unknown symbol type: "+n)}}return{Parser:h,Grammar:r,Rule:t}})});var Zt={};it(Zt,{formatDialect:()=>Se,plsql:()=>pe});var b=t=>t.flatMap(ot),ot=t=>z(lt(t)).map(Et),Et=t=>t.replace(/ +/g," ").trim(),lt=t=>({type:"mandatory_block",items:ne(t,0)[0]}),ne=(t,e,s)=>{let r=[];for(;t[e];){let[E,h]=pt(t,e);if(r.push(E),e=h,t[e]==="|")e++;else if(t[e]==="}"||t[e]==="]"){if(s!==t[e])throw new Error(`Unbalanced parenthesis in: ${t}`);return e++,[r,e]}else if(e===t.length){if(s)throw new Error(`Unbalanced parenthesis in: ${t}`);return[r,e]}else throw new Error(`Unexpected "${t[e]}"`)}return[r,e]},pt=(t,e)=>{let s=[];for(;;){let[r,E]=ct(t,e);if(r)s.push(r),e=E;else break}return s.length===1?[s[0],e]:[{type:"concatenation",items:s},e]},ct=(t,e)=>{if(t[e]==="{")return mt(t,e+1);if(t[e]==="[")return ht(t,e+1);{let s="";for(;t[e]&&/[A-Za-z0-9_ ]/.test(t[e]);)s+=t[e],e++;return[s,e]}},mt=(t,e)=>{let[s,r]=ne(t,e,"}");return[{type:"mandatory_block",items:s},r]},ht=(t,e)=>{let[s,r]=ne(t,e,"]");return[{type:"optional_block",items:s},r]},z=t=>{if(typeof t=="string")return[t];if(t.type==="concatenation")return t.items.map(z).reduce(ut,[""]);if(t.type==="mandatory_block")return t.items.flatMap(z);if(t.type==="optional_block")return["",...t.items.flatMap(z)];throw new Error(`Unknown node type: ${t}`)},ut=(t,e)=>{let s=[];for(let r of t)for(let E of e)s.push(r+E);return s};var a;(function(t){t.QUOTED_IDENTIFIER="QUOTED_IDENTIFIER",t.IDENTIFIER="IDENTIFIER",t.STRING="STRING",t.VARIABLE="VARIABLE",t.RESERVED_DATA_TYPE="RESERVED_DATA_TYPE",t.RESERVED_PARAMETERIZED_DATA_TYPE="RESERVED_PARAMETERIZED_DATA_TYPE",t.RESERVED_KEYWORD="RESERVED_KEYWORD",t.RESERVED_FUNCTION_NAME="RESERVED_FUNCTION_NAME",t.RESERVED_KEYWORD_PHRASE="RESERVED_KEYWORD_PHRASE",t.RESERVED_DATA_TYPE_PHRASE="RESERVED_DATA_TYPE_PHRASE",t.RESERVED_SET_OPERATION="RESERVED_SET_OPERATION",t.RESERVED_CLAUSE="RESERVED_CLAUSE",t.RESERVED_SELECT="RESERVED_SELECT",t.RESERVED_JOIN="RESERVED_JOIN",t.ARRAY_IDENTIFIER="ARRAY_IDENTIFIER",t.ARRAY_KEYWORD="ARRAY_KEYWORD",t.CASE="CASE",t.END="END",t.WHEN="WHEN",t.ELSE="ELSE",t.THEN="THEN",t.LIMIT="LIMIT",t.BETWEEN="BETWEEN",t.AND="AND",t.OR="OR",t.XOR="XOR",t.OPERATOR="OPERATOR",t.COMMA="COMMA",t.ASTERISK="ASTERISK",t.PROPERTY_ACCESS_OPERATOR="PROPERTY_ACCESS_OPERATOR",t.OPEN_PAREN="OPEN_PAREN",t.CLOSE_PAREN="CLOSE_PAREN",t.LINE_COMMENT="LINE_COMMENT",t.BLOCK_COMMENT="BLOCK_COMMENT",t.DISABLE_COMMENT="DISABLE_COMMENT",t.NUMBER="NUMBER",t.NAMED_PARAMETER="NAMED_PARAMETER",t.QUOTED_PARAMETER="QUOTED_PARAMETER",t.NUMBERED_PARAMETER="NUMBERED_PARAMETER",t.POSITIONAL_PARAMETER="POSITIONAL_PARAMETER",t.CUSTOM_PARAMETER="CUSTOM_PARAMETER",t.DELIMITER="DELIMITER",t.EOF="EOF"})(a=a||(a={}));var oe=t=>({type:a.EOF,raw:"\xABEOF\xBB",text:"\xABEOF\xBB",start:t}),Oe=oe(1/0),U=t=>e=>e.type===t.type&&e.text===t.text,Ee={ARRAY:U({text:"ARRAY",type:a.RESERVED_DATA_TYPE}),BY:U({text:"BY",type:a.RESERVED_KEYWORD}),SET:U({text:"SET",type:a.RESERVED_CLAUSE}),STRUCT:U({text:"STRUCT",type:a.RESERVED_DATA_TYPE}),WINDOW:U({text:"WINDOW",type:a.RESERVED_CLAUSE}),VALUES:U({text:"VALUES",type:a.RESERVED_CLAUSE})},Z=t=>t===a.RESERVED_DATA_TYPE||t===a.RESERVED_KEYWORD||t===a.RESERVED_FUNCTION_NAME||t===a.RESERVED_KEYWORD_PHRASE||t===a.RESERVED_DATA_TYPE_PHRASE||t===a.RESERVED_CLAUSE||t===a.RESERVED_SELECT||t===a.RESERVED_SET_OPERATION||t===a.RESERVED_JOIN||t===a.ARRAY_KEYWORD||t===a.CASE||t===a.END||t===a.WHEN||t===a.ELSE||t===a.THEN||t===a.LIMIT||t===a.BETWEEN||t===a.AND||t===a.OR||t===a.XOR,ye=t=>t===a.AND||t===a.OR||t===a.XOR;var de=["ADD","AGENT","AGGREGATE","ALL","ALTER","AND","ANY","ARROW","AS","ASC","AT","ATTRIBUTE","AUTHID","AVG","BEGIN","BETWEEN","BLOCK","BODY","BOTH","BOUND","BULK","BY","BYTE","CALL","CALLING","CASCADE","CASE","CHARSET","CHARSETFORM","CHARSETID","CHECK","CLOSE","CLUSTER","CLUSTERS","COLAUTH","COLLECT","COLUMNS","COMMENT","COMMIT","COMMITTED","COMPILED","COMPRESS","CONNECT","CONSTANT","CONSTRUCTOR","CONTEXT","CONVERT","COUNT","CRASH","CREATE","CURRENT","CURSOR","CUSTOMDATUM","DANGLING","DATA","DAY","DECLARE","DEFAULT","DEFINE","DELETE","DESC","DETERMINISTIC","DISTINCT","DROP","DURATION","ELEMENT","ELSE","ELSIF","EMPTY","END","ESCAPE","EXCEPT","EXCEPTION","EXCEPTIONS","EXCLUSIVE","EXECUTE","EXISTS","EXIT","EXTERNAL","FETCH","FINAL","FIXED","FOR","FORALL","FORCE","FORM","FROM","FUNCTION","GENERAL","GOTO","GRANT","GROUP","HASH","HAVING","HEAP","HIDDEN","HOUR","IDENTIFIED","IF","IMMEDIATE","IN","INCLUDING","INDEX","INDEXES","INDICATOR","INDICES","INFINITE","INSERT","INSTANTIABLE","INTERFACE","INTERSECT","INTERVAL","INTO","INVALIDATE","IS","ISOLATION","JAVA","LANGUAGE","LARGE","LEADING","LENGTH","LEVEL","LIBRARY","LIKE","LIKE2","LIKE4","LIKEC","LIMIT","LIMITED","LOCAL","LOCK","LOOP","MAP","MAX","MAXLEN","MEMBER","MERGE","MIN","MINUS","MINUTE","MOD","MODE","MODIFY","MONTH","MULTISET","NAME","NAN","NATIONAL","NATIVE","NEW","NOCOMPRESS","NOCOPY","NOT","NOWAIT","NULL","OBJECT","OCICOLL","OCIDATE","OCIDATETIME","OCIDURATION","OCIINTERVAL","OCILOBLOCATOR","OCINUMBER","OCIRAW","OCIREF","OCIREFCURSOR","OCIROWID","OCISTRING","OCITYPE","OF","ON","ONLY","OPAQUE","OPEN","OPERATOR","OPTION","OR","ORACLE","ORADATA","ORDER","OVERLAPS","ORGANIZATION","ORLANY","ORLVARY","OTHERS","OUT","OVERRIDING","PACKAGE","PARALLEL_ENABLE","PARAMETER","PARAMETERS","PARTITION","PASCAL","PIPE","PIPELINED","PRAGMA","PRIOR","PRIVATE","PROCEDURE","PUBLIC","RAISE","RANGE","READ","RECORD","REF","REFERENCE","REM","REMAINDER","RENAME","RESOURCE","RESULT","RETURN","RETURNING","REVERSE","REVOKE","ROLLBACK","ROW","SAMPLE","SAVE","SAVEPOINT","SB1","SB2","SB4","SECOND","SEGMENT","SELECT","SELF","SEPARATE","SEQUENCE","SERIALIZABLE","SET","SHARE","SHORT","SIZE","SIZE_T","SOME","SPARSE","SQL","SQLCODE","SQLDATA","SQLNAME","SQLSTATE","STANDARD","START","STATIC","STDDEV","STORED","STRING","STRUCT","STYLE","SUBMULTISET","SUBPARTITION","SUBSTITUTABLE","SUBTYPE","SUM","SYNONYM","TABAUTH","TABLE","TDO","THE","THEN","TIME","TIMEZONE_ABBR","TIMEZONE_HOUR","TIMEZONE_MINUTE","TIMEZONE_REGION","TO","TRAILING","TRANSAC","TRANSACTIONAL","TRUSTED","TYPE","UB1","UB2","UB4","UNDER","UNION","UNIQUE","UNSIGNED","UNTRUSTED","UPDATE","USE","USING","VALIST","VALUE","VALUES","VARIABLE","VARIANCE","VARRAY","VIEW","VIEWS","VOID","WHEN","WHERE","WHILE","WITH","WORK","WRAPPED","WRITE","YEAR","ZONE"],xe=["ARRAY","BFILE_BASE","BINARY","BLOB_BASE","CHAR VARYING","CHAR_BASE","CHAR","CHARACTER VARYING","CHARACTER","CLOB_BASE","DATE_BASE","DATE","DECIMAL","DOUBLE","FLOAT","INT","INTERVAL DAY","INTERVAL YEAR","LONG","NATIONAL CHAR VARYING","NATIONAL CHAR","NATIONAL CHARACTER VARYING","NATIONAL CHARACTER","NCHAR VARYING","NCHAR","NCHAR","NUMBER_BASE","NUMBER","NUMBERIC","NVARCHAR","PRECISION","RAW","TIMESTAMP","UROWID","VARCHAR","VARCHAR2"];var Ce=["ABS","ACOS","ASIN","ATAN","ATAN2","BITAND","CEIL","COS","COSH","EXP","FLOOR","LN","LOG","MOD","NANVL","POWER","REMAINDER","ROUND","SIGN","SIN","SINH","SQRT","TAN","TANH","TRUNC","WIDTH_BUCKET","CHR","CONCAT","INITCAP","LOWER","LPAD","LTRIM","NLS_INITCAP","NLS_LOWER","NLSSORT","NLS_UPPER","REGEXP_REPLACE","REGEXP_SUBSTR","REPLACE","RPAD","RTRIM","SOUNDEX","SUBSTR","TRANSLATE","TREAT","TRIM","UPPER","NLS_CHARSET_DECL_LEN","NLS_CHARSET_ID","NLS_CHARSET_NAME","ASCII","INSTR","LENGTH","REGEXP_INSTR","ADD_MONTHS","CURRENT_DATE","CURRENT_TIMESTAMP","DBTIMEZONE","EXTRACT","FROM_TZ","LAST_DAY","LOCALTIMESTAMP","MONTHS_BETWEEN","NEW_TIME","NEXT_DAY","NUMTODSINTERVAL","NUMTOYMINTERVAL","ROUND","SESSIONTIMEZONE","SYS_EXTRACT_UTC","SYSDATE","SYSTIMESTAMP","TO_CHAR","TO_TIMESTAMP","TO_TIMESTAMP_TZ","TO_DSINTERVAL","TO_YMINTERVAL","TRUNC","TZ_OFFSET","GREATEST","LEAST","ASCIISTR","BIN_TO_NUM","CAST","CHARTOROWID","COMPOSE","CONVERT","DECOMPOSE","HEXTORAW","NUMTODSINTERVAL","NUMTOYMINTERVAL","RAWTOHEX","RAWTONHEX","ROWIDTOCHAR","ROWIDTONCHAR","SCN_TO_TIMESTAMP","TIMESTAMP_TO_SCN","TO_BINARY_DOUBLE","TO_BINARY_FLOAT","TO_CHAR","TO_CLOB","TO_DATE","TO_DSINTERVAL","TO_LOB","TO_MULTI_BYTE","TO_NCHAR","TO_NCLOB","TO_NUMBER","TO_DSINTERVAL","TO_SINGLE_BYTE","TO_TIMESTAMP","TO_TIMESTAMP_TZ","TO_YMINTERVAL","TO_YMINTERVAL","TRANSLATE","UNISTR","BFILENAME","EMPTY_BLOB,","EMPTY_CLOB","CARDINALITY","COLLECT","POWERMULTISET","POWERMULTISET_BY_CARDINALITY","SET","SYS_CONNECT_BY_PATH","CLUSTER_ID","CLUSTER_PROBABILITY","CLUSTER_SET","FEATURE_ID","FEATURE_SET","FEATURE_VALUE","PREDICTION","PREDICTION_COST","PREDICTION_DETAILS","PREDICTION_PROBABILITY","PREDICTION_SET","APPENDCHILDXML","DELETEXML","DEPTH","EXTRACT","EXISTSNODE","EXTRACTVALUE","INSERTCHILDXML","INSERTXMLBEFORE","PATH","SYS_DBURIGEN","SYS_XMLAGG","SYS_XMLGEN","UPDATEXML","XMLAGG","XMLCDATA","XMLCOLATTVAL","XMLCOMMENT","XMLCONCAT","XMLFOREST","XMLPARSE","XMLPI","XMLQUERY","XMLROOT","XMLSEQUENCE","XMLSERIALIZE","XMLTABLE","XMLTRANSFORM","DECODE","DUMP","ORA_HASH","VSIZE","COALESCE","LNNVL","NULLIF","NVL","NVL2","SYS_CONTEXT","SYS_GUID","SYS_TYPEID","UID","USER","USERENV","AVG","COLLECT","CORR","CORR_S","CORR_K","COUNT","COVAR_POP","COVAR_SAMP","CUME_DIST","DENSE_RANK","FIRST","GROUP_ID","GROUPING","GROUPING_ID","LAST","MAX","MEDIAN","MIN","PERCENTILE_CONT","PERCENTILE_DISC","PERCENT_RANK","RANK","REGR_SLOPE","REGR_INTERCEPT","REGR_COUNT","REGR_R2","REGR_AVGX","REGR_AVGY","REGR_SXX","REGR_SYY","REGR_SXY","STATS_BINOMIAL_TEST","STATS_CROSSTAB","STATS_F_TEST","STATS_KS_TEST","STATS_MODE","STATS_MW_TEST","STATS_ONE_WAY_ANOVA","STATS_T_TEST_ONE","STATS_T_TEST_PAIRED","STATS_T_TEST_INDEP","STATS_T_TEST_INDEPU","STATS_WSR_TEST","STDDEV","STDDEV_POP","STDDEV_SAMP","SUM","VAR_POP","VAR_SAMP","VARIANCE","FIRST_VALUE","LAG","LAST_VALUE","LEAD","NTILE","RATIO_TO_REPORT","ROW_NUMBER","DEREF","MAKE_REF","REF","REFTOHEX","VALUE","CV","ITERATION_NUMBER","PRESENTNNV","PRESENTV","PREVIOUS"];var Rt=b(["SELECT [ALL | DISTINCT | UNIQUE]"]),Tt=b(["WITH","FROM","WHERE","GROUP BY","HAVING","PARTITION BY","ORDER [SIBLINGS] BY","OFFSET","FETCH {FIRST | NEXT}","FOR UPDATE [OF]","INSERT [INTO | ALL INTO]","VALUES","SET","MERGE [INTO]","WHEN [NOT] MATCHED [THEN]","UPDATE SET","RETURNING"]),be=b(["CREATE [GLOBAL TEMPORARY | PRIVATE TEMPORARY | SHARDED | DUPLICATED | IMMUTABLE BLOCKCHAIN | BLOCKCHAIN | IMMUTABLE] TABLE"]),le=b(["CREATE [OR REPLACE] [NO FORCE | FORCE] [EDITIONING | EDITIONABLE | EDITIONABLE EDITIONING | NONEDITIONABLE] VIEW","CREATE MATERIALIZED VIEW","UPDATE [ONLY]","DELETE FROM [ONLY]","DROP TABLE","ALTER TABLE","ADD","DROP {COLUMN | UNUSED COLUMNS | COLUMNS CONTINUE}","MODIFY","RENAME TO","RENAME COLUMN","TRUNCATE TABLE","SET SCHEMA","BEGIN","CONNECT BY","DECLARE","EXCEPT","EXCEPTION","LOOP","START WITH"]),At=b(["UNION [ALL]","MINUS","INTERSECT"]),_t=b(["JOIN","{LEFT | RIGHT | FULL} [OUTER] JOIN","{INNER | CROSS} JOIN","NATURAL [INNER] JOIN","NATURAL {LEFT | RIGHT | FULL} [OUTER] JOIN","{CROSS | OUTER} APPLY"]),Nt=b(["ON {UPDATE | DELETE} [SET NULL]","ON COMMIT","{ROWS | RANGE} BETWEEN"]),St=b([]),pe={name:"plsql",tokenizerOptions:{reservedSelect:Rt,reservedClauses:[...Tt,...be,...le],reservedSetOperations:At,reservedJoins:_t,reservedKeywordPhrases:Nt,reservedDataTypePhrases:St,supportsXor:!0,reservedKeywords:de,reservedDataTypes:xe,reservedFunctionNames:Ce,stringTypes:[{quote:"''-qq",prefixes:["N"]},{quote:"q''",prefixes:["N"]}],identTypes:['""-qq'],identChars:{rest:"$#"},variableTypes:[{regex:"&{1,2}[A-Za-z][A-Za-z0-9_$#]*"}],paramTypes:{numbered:[":"],named:[":"]},operators:["**",":=","%","~=","^=",">>","<<","=>","@","||"],postProcess:ft},formatOptions:{alwaysDenseOperators:["@"],onelineClauses:[...be,...le],tabularOnelineClauses:le}};function ft(t){let e=Oe;return t.map(s=>Ee.SET(s)&&Ee.BY(e)?Object.assign(Object.assign({},s),{type:a.RESERVED_KEYWORD}):(Z(s.type)&&(e=s),s))}var D=t=>t[t.length-1],ce=t=>t.sort((e,s)=>s.length-e.length||e.localeCompare(s));var B=t=>t.replace(/\s+/gu," "),J=t=>/\n/.test(t);var y=t=>t.replace(/[.*+?^${}()|[\]\\]/gu,"\\$&"),me=/\s+/uy,L=t=>new RegExp(`(?:${t})`,"uy"),It=t=>t.split("").map(e=>/ /gu.test(e)?"\\s+":`[${e.toUpperCase()}${e.toLowerCase()}]`).join(""),De=t=>t+"(?:-"+t+")*",Le=({prefixes:t,requirePrefix:e})=>`(?:${t.map(It).join("|")}${e?"":"|"})`;var ge=t=>new RegExp(`(?:${t.map(y).join("|")}).*?(?=\r
|\r|
|$)`,"uy"),he=(t,e=[])=>{let s=t==="open"?0:1,r=["()",...e].map(E=>E[s]);return L(r.map(y).join("|"))},ue=t=>L(`${ce(t).map(y).join("|")}`),Ot=({rest:t,dashes:e})=>t||e?`(?![${t||""}${e?"-":""}])`:"",C=(t,e={})=>{if(t.length===0)return/^\b$/u;let s=Ot(e),r=ce(t).map(y).join("|").replace(/ /gu,"\\s+");return new RegExp(`(?:${r})${s}\\b`,"iuy")},ee=(t,e)=>{if(!t.length)return;let s=t.map(y).join("|");return L(`(?:${s})(?:${e})`)},yt=()=>{let t={"<":">","[":"]","(":")","{":"}"},e="{left}(?:(?!{right}').)*?{right}",s=Object.entries(t).map(([A,d])=>e.replace(/{left}/g,y(A)).replace(/{right}/g,y(d))),r=y(Object.keys(t).join(""));return`[Qq]'(?:${String.raw`(?<tag>[^\s${r}])(?:(?!\k<tag>').)*?\k<tag>`}|${s.join("|")})'`},Pe={"``":"(?:`[^`]*`)+","[]":String.raw`(?:\[[^\]]*\])(?:\][^\]]*\])*`,'""-qq':String.raw`(?:"[^"]*")+`,'""-bs':String.raw`(?:"[^"\\]*(?:\\.[^"\\]*)*")`,'""-qq-bs':String.raw`(?:"[^"\\]*(?:\\.[^"\\]*)*")+`,'""-raw':String.raw`(?:"[^"]*")`,"''-qq":String.raw`(?:'[^']*')+`,"''-bs":String.raw`(?:'[^'\\]*(?:\\.[^'\\]*)*')`,"''-qq-bs":String.raw`(?:'[^'\\]*(?:\\.[^'\\]*)*')+`,"''-raw":String.raw`(?:'[^']*')`,$$:String.raw`(?<tag>\$\w*\$)[\s\S]*?\k<tag>`,"'''..'''":String.raw`'''[^\\]*?(?:\\.[^\\]*?)*?'''`,'""".."""':String.raw`"""[^\\]*?(?:\\.[^\\]*?)*?"""`,"{}":String.raw`(?:\{[^\}]*\})`,"q''":yt()},Me=t=>typeof t=="string"?Pe[t]:"regex"in t?t.regex:Le(t)+Pe[t.quote],we=t=>L(t.map(e=>"regex"in e?e.regex:Me(e)).join("|")),Re=t=>t.map(Me).join("|"),Te=t=>L(Re(t)),$e=(t={})=>L(Ae(t)),Ae=({first:t,rest:e,dashes:s,allowFirstCharNumber:r}={})=>{let E="\\p{Alphabetic}\\p{Mark}_",h="\\p{Decimal_Number}",A=y(t??""),d=y(e??""),n=r?`[${E}${h}${A}][${E}${h}${d}]*`:`[${E}${A}][${E}${h}${d}]*`;return s?De(n):n};function te(t,e){let s=t.slice(0,e).split(/\n/);return{line:s.length,col:s[s.length-1].length+1}}var F=class{constructor(e,s){this.rules=e,this.dialectName=s,this.input="",this.index=0}tokenize(e){this.input=e,this.index=0;let s=[],r;for(;this.index<this.input.length;){let E=this.getWhitespace();if(this.index<this.input.length){if(r=this.getNextToken(),!r)throw this.createParseError();s.push(Object.assign(Object.assign({},r),{precedingWhitespace:E}))}}return s}createParseError(){let e=this.input.slice(this.index,this.index+10),{line:s,col:r}=te(this.input,this.index);return new Error(`Parse error: Unexpected "${e}" at line ${s} column ${r}.
${this.dialectInfo()}`)}dialectInfo(){return this.dialectName==="sql"?`This likely happens because you're using the default "sql" dialect.
If possible, please select a more specific dialect (like sqlite, postgresql, etc).`:`SQL dialect used: "${this.dialectName}".`}getWhitespace(){me.lastIndex=this.index;let e=me.exec(this.input);if(e)return this.index+=e[0].length,e[0]}getNextToken(){for(let e of this.rules){let s=this.match(e);if(s)return s}}match(e){e.regex.lastIndex=this.index;let s=e.regex.exec(this.input);if(s){let r=s[0],E={type:e.type,raw:r,text:e.text?e.text(r):r,start:this.index};return e.key&&(E.key=e.key(r)),this.index+=r.length,E}}};var ve=/\/\*/uy,xt=/[\s\S]/uy,Ct=/\*\//uy,se=class{constructor(){this.lastIndex=0}exec(e){let s="",r,E=0;if(r=this.matchSection(ve,e))s+=r,E++;else return null;for(;E>0;)if(r=this.matchSection(ve,e))s+=r,E++;else if(r=this.matchSection(Ct,e))s+=r,E--;else if(r=this.matchSection(xt,e))s+=r;else return null;return[s]}matchSection(e,s){e.lastIndex=this.lastIndex;let r=e.exec(s);return r&&(this.lastIndex+=r[0].length),r?r[0]:null}};var G=class{constructor(e,s){this.cfg=e,this.dialectName=s,this.rulesBeforeParams=this.buildRulesBeforeParams(e),this.rulesAfterParams=this.buildRulesAfterParams(e)}tokenize(e,s){let r=[...this.rulesBeforeParams,...this.buildParamRules(this.cfg,s),...this.rulesAfterParams],E=new F(r,this.dialectName).tokenize(e);return this.cfg.postProcess?this.cfg.postProcess(E):E}buildRulesBeforeParams(e){var s,r,E;return this.validRules([{type:a.DISABLE_COMMENT,regex:/(\/\* *sql-formatter-disable *\*\/[\s\S]*?(?:\/\* *sql-formatter-enable *\*\/|$))/uy},{type:a.BLOCK_COMMENT,regex:e.nestedBlockComments?new se:/(\/\*[^]*?\*\/)/uy},{type:a.LINE_COMMENT,regex:ge((s=e.lineCommentTypes)!==null&&s!==void 0?s:["--"])},{type:a.QUOTED_IDENTIFIER,regex:Te(e.identTypes)},{type:a.NUMBER,regex:e.underscoresInNumbers?/(?:0x[0-9a-fA-F_]+|0b[01_]+|(?:-\s*)?(?:[0-9_]*\.[0-9_]+|[0-9_]+(?:\.[0-9_]*)?)(?:[eE][-+]?[0-9_]+(?:\.[0-9_]+)?)?)(?![\w\p{Alphabetic}])/uy:/(?:0x[0-9a-fA-F]+|0b[01]+|(?:-\s*)?(?:[0-9]*\.[0-9]+|[0-9]+(?:\.[0-9]*)?)(?:[eE][-+]?[0-9]+(?:\.[0-9]+)?)?)(?![\w\p{Alphabetic}])/uy},{type:a.RESERVED_KEYWORD_PHRASE,regex:C((r=e.reservedKeywordPhrases)!==null&&r!==void 0?r:[],e.identChars),text:S},{type:a.RESERVED_DATA_TYPE_PHRASE,regex:C((E=e.reservedDataTypePhrases)!==null&&E!==void 0?E:[],e.identChars),text:S},{type:a.CASE,regex:/CASE\b/iuy,text:S},{type:a.END,regex:/END\b/iuy,text:S},{type:a.BETWEEN,regex:/BETWEEN\b/iuy,text:S},{type:a.LIMIT,regex:e.reservedClauses.includes("LIMIT")?/LIMIT\b/iuy:void 0,text:S},{type:a.RESERVED_CLAUSE,regex:C(e.reservedClauses,e.identChars),text:S},{type:a.RESERVED_SELECT,regex:C(e.reservedSelect,e.identChars),text:S},{type:a.RESERVED_SET_OPERATION,regex:C(e.reservedSetOperations,e.identChars),text:S},{type:a.WHEN,regex:/WHEN\b/iuy,text:S},{type:a.ELSE,regex:/ELSE\b/iuy,text:S},{type:a.THEN,regex:/THEN\b/iuy,text:S},{type:a.RESERVED_JOIN,regex:C(e.reservedJoins,e.identChars),text:S},{type:a.AND,regex:/AND\b/iuy,text:S},{type:a.OR,regex:/OR\b/iuy,text:S},{type:a.XOR,regex:e.supportsXor?/XOR\b/iuy:void 0,text:S},...e.operatorKeyword?[{type:a.OPERATOR,regex:/OPERATOR *\([^)]+\)/iuy}]:[],{type:a.RESERVED_FUNCTION_NAME,regex:C(e.reservedFunctionNames,e.identChars),text:S},{type:a.RESERVED_DATA_TYPE,regex:C(e.reservedDataTypes,e.identChars),text:S},{type:a.RESERVED_KEYWORD,regex:C(e.reservedKeywords,e.identChars),text:S},{type:a.STRING,regex:Te(e.stringTypes)}])}buildRulesAfterParams(e){var s,r;return this.validRules([{type:a.VARIABLE,regex:e.variableTypes?we(e.variableTypes):void 0},{type:a.IDENTIFIER,regex:$e(e.identChars)},{type:a.DELIMITER,regex:/[;]/uy},{type:a.COMMA,regex:/[,]/y},{type:a.OPEN_PAREN,regex:he("open",e.extraParens)},{type:a.CLOSE_PAREN,regex:he("close",e.extraParens)},{type:a.OPERATOR,regex:ue(["+","-","/",">","<","=","<>","<=",">=","!=",...(s=e.operators)!==null&&s!==void 0?s:[]])},{type:a.ASTERISK,regex:/[*]/uy},{type:a.PROPERTY_ACCESS_OPERATOR,regex:ue([".",...(r=e.propertyAccessOperators)!==null&&r!==void 0?r:[]])}])}buildParamRules(e,s){var r,E,h,A,d;let n={named:s?.named||((r=e.paramTypes)===null||r===void 0?void 0:r.named)||[],quoted:s?.quoted||((E=e.paramTypes)===null||E===void 0?void 0:E.quoted)||[],numbered:s?.numbered||((h=e.paramTypes)===null||h===void 0?void 0:h.numbered)||[],positional:typeof s?.positional=="boolean"?s.positional:(A=e.paramTypes)===null||A===void 0?void 0:A.positional,custom:s?.custom||((d=e.paramTypes)===null||d===void 0?void 0:d.custom)||[]};return this.validRules([{type:a.NAMED_PARAMETER,regex:ee(n.named,Ae(e.paramChars||e.identChars)),key:o=>o.slice(1)},{type:a.QUOTED_PARAMETER,regex:ee(n.quoted,Re(e.identTypes)),key:o=>(({tokenKey:l,quoteChar:p})=>l.replace(new RegExp(y("\\"+p),"gu"),p))({tokenKey:o.slice(2,-1),quoteChar:o.slice(-1)})},{type:a.NUMBERED_PARAMETER,regex:ee(n.numbered,"[0-9]+"),key:o=>o.slice(1)},{type:a.POSITIONAL_PARAMETER,regex:n.positional?/[?]/y:void 0},...n.custom.map(o=>{var l;return{type:a.CUSTOM_PARAMETER,regex:L(o.regex),key:(l=o.key)!==null&&l!==void 0?l:(p=>p)}})])}validRules(e){return e.filter(s=>!!s.regex)}},S=t=>B(t.toUpperCase());var Ue=new Map,Be=t=>{let e=Ue.get(t);return e||(e=bt(t),Ue.set(t,e)),e},bt=t=>({tokenizer:new G(t.tokenizerOptions,t.name),formatOptions:Dt(t)}),Dt=({tokenizerOptions:t,formatOptions:e})=>{var s,r;return{alwaysDenseOperators:e.alwaysDenseOperators||[],onelineClauses:Object.fromEntries(e.onelineClauses.map(E=>[E,!0])),tabularOnelineClauses:Object.fromEntries(((s=e.tabularOnelineClauses)!==null&&s!==void 0?s:e.onelineClauses).map(E=>[E,!0])),identifierDashes:!!(!((r=t.identChars)===null||r===void 0)&&r.dashes)}};function Ve(t){return t.indentStyle==="tabularLeft"||t.indentStyle==="tabularRight"?" ".repeat(10):t.useTabs?"	":" ".repeat(t.tabWidth)}function P(t){return t.indentStyle==="tabularLeft"||t.indentStyle==="tabularRight"}var k=class{constructor(e){this.params=e,this.index=0}get({key:e,text:s}){return this.params?e?this.params[e]:this.params[this.index++]:s}getPositionalParameterIndex(){return this.index}setPositionalParameterIndex(e){this.index=e}};var Xe=at(Ye(),1);function He(t){return t.map(Lt).map(Pt).map(wt).map($t).map(vt).map(Ut)}var Lt=(t,e,s)=>{if(Z(t.type)){let r=Ke(s,e);if(r&&r.type===a.PROPERTY_ACCESS_OPERATOR)return Object.assign(Object.assign({},t),{type:a.IDENTIFIER,text:t.raw});let E=V(s,e);if(E&&E.type===a.PROPERTY_ACCESS_OPERATOR)return Object.assign(Object.assign({},t),{type:a.IDENTIFIER,text:t.raw})}return t},Pt=(t,e,s)=>{if(Mt(t)){let r=Ke(s,e);if(r&&gt(r))return Object.assign(Object.assign({},t),{type:a.IDENTIFIER,text:t.raw})}return t},gt=t=>t.type===a.RESERVED_KEYWORD&&t.text==="AS",Mt=t=>t.type===a.RESERVED_SET_OPERATION||t.type===a.RESERVED_JOIN||t.type===a.LIMIT||t.type===a.BETWEEN||t.type===a.CASE||t.type===a.END||t.type===a.WHEN||t.type===a.ELSE||t.type===a.THEN||t.type===a.AND||t.type===a.OR||t.type===a.XOR||t.type===a.RESERVED_CLAUSE&&t.text==="SET",wt=(t,e,s)=>{if(t.type===a.RESERVED_FUNCTION_NAME){let r=V(s,e);if(!r||!Fe(r))return Object.assign(Object.assign({},t),{type:a.IDENTIFIER,text:t.raw})}return t},$t=(t,e,s)=>{if(t.type===a.RESERVED_DATA_TYPE){let r=V(s,e);if(r&&Fe(r))return Object.assign(Object.assign({},t),{type:a.RESERVED_PARAMETERIZED_DATA_TYPE})}return t},vt=(t,e,s)=>{if(t.type===a.IDENTIFIER){let r=V(s,e);if(r&&Ge(r))return Object.assign(Object.assign({},t),{type:a.ARRAY_IDENTIFIER})}return t},Ut=(t,e,s)=>{if(t.type===a.RESERVED_DATA_TYPE){let r=V(s,e);if(r&&Ge(r))return Object.assign(Object.assign({},t),{type:a.ARRAY_KEYWORD})}return t},Ke=(t,e)=>V(t,e,-1),V=(t,e,s=1)=>{let r=1;for(;t[e+r*s]&&Bt(t[e+r*s]);)r++;return t[e+r*s]},Fe=t=>t.type===a.OPEN_PAREN&&t.text==="(",Ge=t=>t.type===a.OPEN_PAREN&&t.text==="[",Bt=t=>t.type===a.BLOCK_COMMENT||t.type===a.LINE_COMMENT;var g=class{constructor(e){this.tokenize=e,this.index=0,this.tokens=[],this.input=""}reset(e,s){this.input=e,this.index=0,this.tokens=this.tokenize(e)}next(){return this.tokens[this.index++]}save(){}formatError(e){let{line:s,col:r}=te(this.input,e.start);return`Parse error at token: ${e.text} at line ${s} column ${r}`}has(e){return e in a}};var c;(function(t){t.statement="statement",t.clause="clause",t.set_operation="set_operation",t.function_call="function_call",t.parameterized_data_type="parameterized_data_type",t.array_subscript="array_subscript",t.property_access="property_access",t.parenthesis="parenthesis",t.between_predicate="between_predicate",t.case_expression="case_expression",t.case_when="case_when",t.case_else="case_else",t.limit_clause="limit_clause",t.all_columns_asterisk="all_columns_asterisk",t.literal="literal",t.identifier="identifier",t.keyword="keyword",t.data_type="data_type",t.parameter="parameter",t.operator="operator",t.comma="comma",t.line_comment="line_comment",t.block_comment="block_comment",t.disable_comment="disable_comment"})(c=c||(c={}));function ie(t){return t[0]}var m=new g(t=>[]),M=([[t]])=>t,f=t=>({type:c.keyword,tokenType:t.type,text:t.text,raw:t.raw}),ke=t=>({type:c.data_type,text:t.text,raw:t.raw}),w=t=>{let e=[];for(let s=t;s;s=s.previous)e.push(s.value);return e.reverse(),e},I=(t,{leading:e,trailing:s})=>(e?.length&&(t=Object.assign(Object.assign({},t),{leadingComments:e})),s?.length&&(t=Object.assign(Object.assign({},t),{trailingComments:s})),t),Vt=(t,{leading:e,trailing:s})=>{if(e?.length){let[r,...E]=t;t=[I(r,{leading:e}),...E]}if(s?.length){let r=t.slice(0,-1),E=t[t.length-1];t=[...r,I(E,{trailing:s})]}return t},Wt={Lexer:m,ParserRules:[{name:"main$ebnf$1",symbols:[]},{name:"main$ebnf$1",symbols:["main$ebnf$1","statement"],postprocess:t=>t[0].concat([t[1]])},{name:"main",symbols:["main$ebnf$1"],postprocess:([t])=>{let e=t[t.length-1];return e&&!e.hasSemicolon?e.children.length>0?t:t.slice(0,-1):t}},{name:"statement$subexpression$1",symbols:[m.has("DELIMITER")?{type:"DELIMITER"}:DELIMITER]},{name:"statement$subexpression$1",symbols:[m.has("EOF")?{type:"EOF"}:EOF]},{name:"statement",symbols:["expressions_or_clauses","statement$subexpression$1"],postprocess:([t,[e]])=>({type:c.statement,children:w(t),hasSemicolon:e.type===a.DELIMITER})},{name:"expressions_or_clauses",symbols:["expression_list"],postprocess:ie},{name:"expressions_or_clauses",symbols:["expressions_or_clauses","clause"],postprocess:([t,e])=>({previous:t,value:e})},{name:"expression_list",symbols:[],postprocess:()=>{}},{name:"expression_list",symbols:["expression_list","free_form_sql"],postprocess:([t,e])=>({previous:t,value:e})},{name:"clause$subexpression$1",symbols:["limit_clause"]},{name:"clause$subexpression$1",symbols:["select_clause"]},{name:"clause$subexpression$1",symbols:["other_clause"]},{name:"clause$subexpression$1",symbols:["set_operation"]},{name:"clause",symbols:["clause$subexpression$1"],postprocess:M},{name:"limit_clause$ebnf$1$subexpression$1$ebnf$1",symbols:["free_form_sql"]},{name:"limit_clause$ebnf$1$subexpression$1$ebnf$1",symbols:["limit_clause$ebnf$1$subexpression$1$ebnf$1","free_form_sql"],postprocess:t=>t[0].concat([t[1]])},{name:"limit_clause$ebnf$1$subexpression$1",symbols:[m.has("COMMA")?{type:"COMMA"}:COMMA,"limit_clause$ebnf$1$subexpression$1$ebnf$1"]},{name:"limit_clause$ebnf$1",symbols:["limit_clause$ebnf$1$subexpression$1"],postprocess:ie},{name:"limit_clause$ebnf$1",symbols:[],postprocess:()=>null},{name:"limit_clause",symbols:[m.has("LIMIT")?{type:"LIMIT"}:LIMIT,"_","expression_chain_","limit_clause$ebnf$1"],postprocess:([t,e,s,r])=>{if(r){let[E,h]=r;return{type:c.limit_clause,limitKw:I(f(t),{trailing:e}),offset:s,count:h}}else return{type:c.limit_clause,limitKw:I(f(t),{trailing:e}),count:s}}},{name:"select_clause$subexpression$1",symbols:["all_columns_asterisk","expression_list"]},{name:"select_clause$subexpression$1",symbols:["asteriskless_free_form_sql","expression_list"]},{name:"select_clause",symbols:[m.has("RESERVED_SELECT")?{type:"RESERVED_SELECT"}:RESERVED_SELECT,"select_clause$subexpression$1"],postprocess:([t,[e,s]])=>({type:c.clause,nameKw:f(t),get children(){return[e,...w(s)]}})},{name:"select_clause",symbols:[m.has("RESERVED_SELECT")?{type:"RESERVED_SELECT"}:RESERVED_SELECT],postprocess:([t])=>({type:c.clause,nameKw:f(t),children:[]})},{name:"all_columns_asterisk",symbols:[m.has("ASTERISK")?{type:"ASTERISK"}:ASTERISK],postprocess:()=>({type:c.all_columns_asterisk})},{name:"other_clause",symbols:[m.has("RESERVED_CLAUSE")?{type:"RESERVED_CLAUSE"}:RESERVED_CLAUSE,"expression_list"],postprocess:([t,e])=>({type:c.clause,nameKw:f(t),get children(){return w(e)}})},{name:"set_operation",symbols:[m.has("RESERVED_SET_OPERATION")?{type:"RESERVED_SET_OPERATION"}:RESERVED_SET_OPERATION,"expression_list"],postprocess:([t,e])=>({type:c.set_operation,nameKw:f(t),get children(){return w(e)}})},{name:"expression_chain_$ebnf$1",symbols:["expression_with_comments_"]},{name:"expression_chain_$ebnf$1",symbols:["expression_chain_$ebnf$1","expression_with_comments_"],postprocess:t=>t[0].concat([t[1]])},{name:"expression_chain_",symbols:["expression_chain_$ebnf$1"],postprocess:ie},{name:"expression_chain$ebnf$1",symbols:[]},{name:"expression_chain$ebnf$1",symbols:["expression_chain$ebnf$1","_expression_with_comments"],postprocess:t=>t[0].concat([t[1]])},{name:"expression_chain",symbols:["expression","expression_chain$ebnf$1"],postprocess:([t,e])=>[t,...e]},{name:"andless_expression_chain$ebnf$1",symbols:[]},{name:"andless_expression_chain$ebnf$1",symbols:["andless_expression_chain$ebnf$1","_andless_expression_with_comments"],postprocess:t=>t[0].concat([t[1]])},{name:"andless_expression_chain",symbols:["andless_expression","andless_expression_chain$ebnf$1"],postprocess:([t,e])=>[t,...e]},{name:"expression_with_comments_",symbols:["expression","_"],postprocess:([t,e])=>I(t,{trailing:e})},{name:"_expression_with_comments",symbols:["_","expression"],postprocess:([t,e])=>I(e,{leading:t})},{name:"_andless_expression_with_comments",symbols:["_","andless_expression"],postprocess:([t,e])=>I(e,{leading:t})},{name:"free_form_sql$subexpression$1",symbols:["asteriskless_free_form_sql"]},{name:"free_form_sql$subexpression$1",symbols:["asterisk"]},{name:"free_form_sql",symbols:["free_form_sql$subexpression$1"],postprocess:M},{name:"asteriskless_free_form_sql$subexpression$1",symbols:["asteriskless_andless_expression"]},{name:"asteriskless_free_form_sql$subexpression$1",symbols:["logic_operator"]},{name:"asteriskless_free_form_sql$subexpression$1",symbols:["comma"]},{name:"asteriskless_free_form_sql$subexpression$1",symbols:["comment"]},{name:"asteriskless_free_form_sql$subexpression$1",symbols:["other_keyword"]},{name:"asteriskless_free_form_sql",symbols:["asteriskless_free_form_sql$subexpression$1"],postprocess:M},{name:"expression$subexpression$1",symbols:["andless_expression"]},{name:"expression$subexpression$1",symbols:["logic_operator"]},{name:"expression",symbols:["expression$subexpression$1"],postprocess:M},{name:"andless_expression$subexpression$1",symbols:["asteriskless_andless_expression"]},{name:"andless_expression$subexpression$1",symbols:["asterisk"]},{name:"andless_expression",symbols:["andless_expression$subexpression$1"],postprocess:M},{name:"asteriskless_andless_expression$subexpression$1",symbols:["atomic_expression"]},{name:"asteriskless_andless_expression$subexpression$1",symbols:["between_predicate"]},{name:"asteriskless_andless_expression$subexpression$1",symbols:["case_expression"]},{name:"asteriskless_andless_expression",symbols:["asteriskless_andless_expression$subexpression$1"],postprocess:M},{name:"atomic_expression$subexpression$1",symbols:["array_subscript"]},{name:"atomic_expression$subexpression$1",symbols:["function_call"]},{name:"atomic_expression$subexpression$1",symbols:["property_access"]},{name:"atomic_expression$subexpression$1",symbols:["parenthesis"]},{name:"atomic_expression$subexpression$1",symbols:["curly_braces"]},{name:"atomic_expression$subexpression$1",symbols:["square_brackets"]},{name:"atomic_expression$subexpression$1",symbols:["operator"]},{name:"atomic_expression$subexpression$1",symbols:["identifier"]},{name:"atomic_expression$subexpression$1",symbols:["parameter"]},{name:"atomic_expression$subexpression$1",symbols:["literal"]},{name:"atomic_expression$subexpression$1",symbols:["data_type"]},{name:"atomic_expression$subexpression$1",symbols:["keyword"]},{name:"atomic_expression",symbols:["atomic_expression$subexpression$1"],postprocess:M},{name:"array_subscript",symbols:[m.has("ARRAY_IDENTIFIER")?{type:"ARRAY_IDENTIFIER"}:ARRAY_IDENTIFIER,"_","square_brackets"],postprocess:([t,e,s])=>({type:c.array_subscript,array:I({type:c.identifier,quoted:!1,text:t.text},{trailing:e}),parenthesis:s})},{name:"array_subscript",symbols:[m.has("ARRAY_KEYWORD")?{type:"ARRAY_KEYWORD"}:ARRAY_KEYWORD,"_","square_brackets"],postprocess:([t,e,s])=>({type:c.array_subscript,array:I(f(t),{trailing:e}),parenthesis:s})},{name:"function_call",symbols:[m.has("RESERVED_FUNCTION_NAME")?{type:"RESERVED_FUNCTION_NAME"}:RESERVED_FUNCTION_NAME,"_","parenthesis"],postprocess:([t,e,s])=>({type:c.function_call,nameKw:I(f(t),{trailing:e}),parenthesis:s})},{name:"parenthesis",symbols:[{literal:"("},"expressions_or_clauses",{literal:")"}],postprocess:([t,e,s])=>({type:c.parenthesis,children:w(e),openParen:"(",closeParen:")"})},{name:"curly_braces",symbols:[{literal:"{"},"expression_list",{literal:"}"}],postprocess:([t,e,s])=>({type:c.parenthesis,children:w(e),openParen:"{",closeParen:"}"})},{name:"square_brackets",symbols:[{literal:"["},"expression_list",{literal:"]"}],postprocess:([t,e,s])=>({type:c.parenthesis,children:w(e),openParen:"[",closeParen:"]"})},{name:"property_access$subexpression$1",symbols:["identifier"]},{name:"property_access$subexpression$1",symbols:["array_subscript"]},{name:"property_access$subexpression$1",symbols:["all_columns_asterisk"]},{name:"property_access$subexpression$1",symbols:["parameter"]},{name:"property_access",symbols:["atomic_expression","_",m.has("PROPERTY_ACCESS_OPERATOR")?{type:"PROPERTY_ACCESS_OPERATOR"}:PROPERTY_ACCESS_OPERATOR,"_","property_access$subexpression$1"],postprocess:([t,e,s,r,[E]])=>({type:c.property_access,object:I(t,{trailing:e}),operator:s.text,property:I(E,{leading:r})})},{name:"between_predicate",symbols:[m.has("BETWEEN")?{type:"BETWEEN"}:BETWEEN,"_","andless_expression_chain","_",m.has("AND")?{type:"AND"}:AND,"_","andless_expression"],postprocess:([t,e,s,r,E,h,A])=>({type:c.between_predicate,betweenKw:f(t),expr1:Vt(s,{leading:e,trailing:r}),andKw:f(E),expr2:[I(A,{leading:h})]})},{name:"case_expression$ebnf$1",symbols:["expression_chain_"],postprocess:ie},{name:"case_expression$ebnf$1",symbols:[],postprocess:()=>null},{name:"case_expression$ebnf$2",symbols:[]},{name:"case_expression$ebnf$2",symbols:["case_expression$ebnf$2","case_clause"],postprocess:t=>t[0].concat([t[1]])},{name:"case_expression",symbols:[m.has("CASE")?{type:"CASE"}:CASE,"_","case_expression$ebnf$1","case_expression$ebnf$2",m.has("END")?{type:"END"}:END],postprocess:([t,e,s,r,E])=>({type:c.case_expression,caseKw:I(f(t),{trailing:e}),endKw:f(E),expr:s||[],clauses:r})},{name:"case_clause",symbols:[m.has("WHEN")?{type:"WHEN"}:WHEN,"_","expression_chain_",m.has("THEN")?{type:"THEN"}:THEN,"_","expression_chain_"],postprocess:([t,e,s,r,E,h])=>({type:c.case_when,whenKw:I(f(t),{trailing:e}),thenKw:I(f(r),{trailing:E}),condition:s,result:h})},{name:"case_clause",symbols:[m.has("ELSE")?{type:"ELSE"}:ELSE,"_","expression_chain_"],postprocess:([t,e,s])=>({type:c.case_else,elseKw:I(f(t),{trailing:e}),result:s})},{name:"comma$subexpression$1",symbols:[m.has("COMMA")?{type:"COMMA"}:COMMA]},{name:"comma",symbols:["comma$subexpression$1"],postprocess:([[t]])=>({type:c.comma})},{name:"asterisk$subexpression$1",symbols:[m.has("ASTERISK")?{type:"ASTERISK"}:ASTERISK]},{name:"asterisk",symbols:["asterisk$subexpression$1"],postprocess:([[t]])=>({type:c.operator,text:t.text})},{name:"operator$subexpression$1",symbols:[m.has("OPERATOR")?{type:"OPERATOR"}:OPERATOR]},{name:"operator",symbols:["operator$subexpression$1"],postprocess:([[t]])=>({type:c.operator,text:t.text})},{name:"identifier$subexpression$1",symbols:[m.has("IDENTIFIER")?{type:"IDENTIFIER"}:IDENTIFIER]},{name:"identifier$subexpression$1",symbols:[m.has("QUOTED_IDENTIFIER")?{type:"QUOTED_IDENTIFIER"}:QUOTED_IDENTIFIER]},{name:"identifier$subexpression$1",symbols:[m.has("VARIABLE")?{type:"VARIABLE"}:VARIABLE]},{name:"identifier",symbols:["identifier$subexpression$1"],postprocess:([[t]])=>({type:c.identifier,quoted:t.type!=="IDENTIFIER",text:t.text})},{name:"parameter$subexpression$1",symbols:[m.has("NAMED_PARAMETER")?{type:"NAMED_PARAMETER"}:NAMED_PARAMETER]},{name:"parameter$subexpression$1",symbols:[m.has("QUOTED_PARAMETER")?{type:"QUOTED_PARAMETER"}:QUOTED_PARAMETER]},{name:"parameter$subexpression$1",symbols:[m.has("NUMBERED_PARAMETER")?{type:"NUMBERED_PARAMETER"}:NUMBERED_PARAMETER]},{name:"parameter$subexpression$1",symbols:[m.has("POSITIONAL_PARAMETER")?{type:"POSITIONAL_PARAMETER"}:POSITIONAL_PARAMETER]},{name:"parameter$subexpression$1",symbols:[m.has("CUSTOM_PARAMETER")?{type:"CUSTOM_PARAMETER"}:CUSTOM_PARAMETER]},{name:"parameter",symbols:["parameter$subexpression$1"],postprocess:([[t]])=>({type:c.parameter,key:t.key,text:t.text})},{name:"literal$subexpression$1",symbols:[m.has("NUMBER")?{type:"NUMBER"}:NUMBER]},{name:"literal$subexpression$1",symbols:[m.has("STRING")?{type:"STRING"}:STRING]},{name:"literal",symbols:["literal$subexpression$1"],postprocess:([[t]])=>({type:c.literal,text:t.text})},{name:"keyword$subexpression$1",symbols:[m.has("RESERVED_KEYWORD")?{type:"RESERVED_KEYWORD"}:RESERVED_KEYWORD]},{name:"keyword$subexpression$1",symbols:[m.has("RESERVED_KEYWORD_PHRASE")?{type:"RESERVED_KEYWORD_PHRASE"}:RESERVED_KEYWORD_PHRASE]},{name:"keyword$subexpression$1",symbols:[m.has("RESERVED_JOIN")?{type:"RESERVED_JOIN"}:RESERVED_JOIN]},{name:"keyword",symbols:["keyword$subexpression$1"],postprocess:([[t]])=>f(t)},{name:"data_type$subexpression$1",symbols:[m.has("RESERVED_DATA_TYPE")?{type:"RESERVED_DATA_TYPE"}:RESERVED_DATA_TYPE]},{name:"data_type$subexpression$1",symbols:[m.has("RESERVED_DATA_TYPE_PHRASE")?{type:"RESERVED_DATA_TYPE_PHRASE"}:RESERVED_DATA_TYPE_PHRASE]},{name:"data_type",symbols:["data_type$subexpression$1"],postprocess:([[t]])=>ke(t)},{name:"data_type",symbols:[m.has("RESERVED_PARAMETERIZED_DATA_TYPE")?{type:"RESERVED_PARAMETERIZED_DATA_TYPE"}:RESERVED_PARAMETERIZED_DATA_TYPE,"_","parenthesis"],postprocess:([t,e,s])=>({type:c.parameterized_data_type,dataType:I(ke(t),{trailing:e}),parenthesis:s})},{name:"logic_operator$subexpression$1",symbols:[m.has("AND")?{type:"AND"}:AND]},{name:"logic_operator$subexpression$1",symbols:[m.has("OR")?{type:"OR"}:OR]},{name:"logic_operator$subexpression$1",symbols:[m.has("XOR")?{type:"XOR"}:XOR]},{name:"logic_operator",symbols:["logic_operator$subexpression$1"],postprocess:([[t]])=>f(t)},{name:"other_keyword$subexpression$1",symbols:[m.has("WHEN")?{type:"WHEN"}:WHEN]},{name:"other_keyword$subexpression$1",symbols:[m.has("THEN")?{type:"THEN"}:THEN]},{name:"other_keyword$subexpression$1",symbols:[m.has("ELSE")?{type:"ELSE"}:ELSE]},{name:"other_keyword$subexpression$1",symbols:[m.has("END")?{type:"END"}:END]},{name:"other_keyword",symbols:["other_keyword$subexpression$1"],postprocess:([[t]])=>f(t)},{name:"_$ebnf$1",symbols:[]},{name:"_$ebnf$1",symbols:["_$ebnf$1","comment"],postprocess:t=>t[0].concat([t[1]])},{name:"_",symbols:["_$ebnf$1"],postprocess:([t])=>t},{name:"comment",symbols:[m.has("LINE_COMMENT")?{type:"LINE_COMMENT"}:LINE_COMMENT],postprocess:([t])=>({type:c.line_comment,text:t.text,precedingWhitespace:t.precedingWhitespace})},{name:"comment",symbols:[m.has("BLOCK_COMMENT")?{type:"BLOCK_COMMENT"}:BLOCK_COMMENT],postprocess:([t])=>({type:c.block_comment,text:t.text,precedingWhitespace:t.precedingWhitespace})},{name:"comment",symbols:[m.has("DISABLE_COMMENT")?{type:"DISABLE_COMMENT"}:DISABLE_COMMENT],postprocess:([t])=>({type:c.disable_comment,text:t.text,precedingWhitespace:t.precedingWhitespace})}],ParserStart:"main"},qe=Wt;var{Parser:Yt,Grammar:Ht}=Xe.default;function je(t){let e={},s=new g(E=>[...He(t.tokenize(E,e)),oe(E.length)]),r=new Yt(Ht.fromCompiled(qe),{lexer:s});return{parse:(E,h)=>{e=h;let{results:A}=r.feed(E);if(A.length===1)return A[0];throw A.length===0?new Error("Parse error: Invalid SQL"):new Error(`Parse error: Ambiguous grammar
${JSON.stringify(A,void 0,2)}`)}}}var i;(function(t){t[t.SPACE=0]="SPACE",t[t.NO_SPACE=1]="NO_SPACE",t[t.NO_NEWLINE=2]="NO_NEWLINE",t[t.NEWLINE=3]="NEWLINE",t[t.MANDATORY_NEWLINE=4]="MANDATORY_NEWLINE",t[t.INDENT=5]="INDENT",t[t.SINGLE_INDENT=6]="SINGLE_INDENT"})(i=i||(i={}));var $=class{constructor(e){this.indentation=e,this.items=[]}add(...e){for(let s of e)switch(s){case i.SPACE:this.items.push(i.SPACE);break;case i.NO_SPACE:this.trimHorizontalWhitespace();break;case i.NO_NEWLINE:this.trimWhitespace();break;case i.NEWLINE:this.trimHorizontalWhitespace(),this.addNewline(i.NEWLINE);break;case i.MANDATORY_NEWLINE:this.trimHorizontalWhitespace(),this.addNewline(i.MANDATORY_NEWLINE);break;case i.INDENT:this.addIndentation();break;case i.SINGLE_INDENT:this.items.push(i.SINGLE_INDENT);break;default:s.startsWith("-")&&this.lastItemEndsWith("-")&&this.items.push(i.SPACE),this.items.push(s)}}lastItemEndsWith(e){let s=D(this.items);return typeof s=="string"&&s.endsWith(e)}trimHorizontalWhitespace(){for(;Kt(D(this.items));)this.items.pop()}trimWhitespace(){for(;Ft(D(this.items));)this.items.pop()}addNewline(e){if(this.items.length>0)switch(D(this.items)){case i.NEWLINE:this.items.pop(),this.items.push(e);break;case i.MANDATORY_NEWLINE:break;default:this.items.push(e);break}}addIndentation(){for(let e=0;e<this.indentation.getLevel();e++)this.items.push(i.SINGLE_INDENT)}toString(){return this.items.map(e=>this.itemToString(e)).join("")}getLayoutItems(){return this.items}isAtStartOfLine(){for(let e=this.items.length-1;e>=0;e--){let s=this.items[e];if(s!==i.SINGLE_INDENT)return s===i.NEWLINE||s===i.MANDATORY_NEWLINE}return!1}itemToString(e){switch(e){case i.SPACE:return" ";case i.NEWLINE:case i.MANDATORY_NEWLINE:return`
`;case i.SINGLE_INDENT:return this.indentation.getSingleIndent();default:return e}}},Kt=t=>t===i.SPACE||t===i.SINGLE_INDENT,Ft=t=>t===i.SPACE||t===i.SINGLE_INDENT||t===i.NEWLINE;function ae(t,e){if(e==="standard")return t;let s=[];return t.length>=10&&t.includes(" ")&&([t,...s]=t.split(" ")),e==="tabularLeft"?t=t.padEnd(9," "):t=t.padStart(9," "),t+["",...s].join(" ")}function _e(t){return ye(t)||t===a.RESERVED_CLAUSE||t===a.RESERVED_SELECT||t===a.RESERVED_SET_OPERATION||t===a.RESERVED_JOIN||t===a.LIMIT}var Ne="top-level",Gt="block-level",v=class{constructor(e){this.indent=e,this.indentTypes=[]}getSingleIndent(){return this.indent}getLevel(){return this.indentTypes.length}increaseTopLevel(){this.indentTypes.push(Ne)}increaseBlockLevel(){this.indentTypes.push(Gt)}decreaseTopLevel(){this.indentTypes.length>0&&D(this.indentTypes)===Ne&&this.indentTypes.pop()}decreaseBlockLevel(){for(;this.indentTypes.length>0&&this.indentTypes.pop()===Ne;);}};var q=class extends ${constructor(e){super(new v("")),this.expressionWidth=e,this.length=0,this.trailingSpace=!1}add(...e){if(e.forEach(s=>this.addToLength(s)),this.length>this.expressionWidth)throw new W;super.add(...e)}addToLength(e){if(typeof e=="string")this.length+=e.length,this.trailingSpace=!1;else{if(e===i.MANDATORY_NEWLINE||e===i.NEWLINE)throw new W;e===i.INDENT||e===i.SINGLE_INDENT||e===i.SPACE?this.trailingSpace||(this.length++,this.trailingSpace=!0):(e===i.NO_NEWLINE||e===i.NO_SPACE)&&this.trailingSpace&&(this.trailingSpace=!1,this.length--)}}},W=class extends Error{};var X=class t{constructor({cfg:e,dialectCfg:s,params:r,layout:E,inline:h=!1,enclosingParenthesis:A}){this.inline=!1,this.nodes=[],this.index=-1,this.cfg=e,this.dialectCfg=s,this.inline=h,this.params=r,this.layout=E,this.enclosingParenthesis=A}format(e){for(this.nodes=e,this.index=0;this.index<this.nodes.length;this.index++)this.formatNode(this.nodes[this.index]);return this.layout}formatNode(e){this.formatComments(e.leadingComments),this.formatNodeWithoutComments(e),this.formatComments(e.trailingComments)}formatNodeWithoutComments(e){switch(e.type){case c.function_call:return this.formatFunctionCall(e);case c.parameterized_data_type:return this.formatParameterizedDataType(e);case c.array_subscript:return this.formatArraySubscript(e);case c.property_access:return this.formatPropertyAccess(e);case c.parenthesis:return this.formatParenthesis(e);case c.between_predicate:return this.formatBetweenPredicate(e);case c.case_expression:return this.formatCaseExpression(e);case c.case_when:return this.formatCaseWhen(e);case c.case_else:return this.formatCaseElse(e);case c.clause:return this.formatClause(e);case c.set_operation:return this.formatSetOperation(e);case c.limit_clause:return this.formatLimitClause(e);case c.all_columns_asterisk:return this.formatAllColumnsAsterisk(e);case c.literal:return this.formatLiteral(e);case c.identifier:return this.formatIdentifier(e);case c.parameter:return this.formatParameter(e);case c.operator:return this.formatOperator(e);case c.comma:return this.formatComma(e);case c.line_comment:return this.formatLineComment(e);case c.block_comment:return this.formatBlockComment(e);case c.disable_comment:return this.formatBlockComment(e);case c.data_type:return this.formatDataType(e);case c.keyword:return this.formatKeywordNode(e)}}formatFunctionCall(e){this.withComments(e.nameKw,()=>{this.layout.add(this.showFunctionKw(e.nameKw))}),this.formatNode(e.parenthesis)}formatParameterizedDataType(e){this.withComments(e.dataType,()=>{this.layout.add(this.showDataType(e.dataType))}),this.formatNode(e.parenthesis)}formatArraySubscript(e){let s;switch(e.array.type){case c.data_type:s=this.showDataType(e.array);break;case c.keyword:s=this.showKw(e.array);break;default:s=this.showIdentifier(e.array);break}this.withComments(e.array,()=>{this.layout.add(s)}),this.formatNode(e.parenthesis)}formatPropertyAccess(e){this.formatNode(e.object),this.layout.add(i.NO_SPACE,e.operator),this.formatNode(e.property)}formatParenthesis(e){let s=this.formatInlineExpression(e.children,e.openParen);s?(this.layout.add(e.openParen),this.layout.add(...s.getLayoutItems()),this.layout.add(i.NO_SPACE,e.closeParen,i.SPACE)):(this.layout.add(e.openParen,i.NEWLINE),P(this.cfg)?(this.layout.add(i.INDENT),this.layout=this.formatSubExpression(e.children,e.openParen)):(this.layout.indentation.increaseBlockLevel(),this.layout.add(i.INDENT),this.layout=this.formatSubExpression(e.children,e.openParen),this.layout.indentation.decreaseBlockLevel()),this.layout.add(i.NEWLINE,i.INDENT,e.closeParen,i.SPACE))}formatBetweenPredicate(e){this.layout.add(this.showKw(e.betweenKw),i.SPACE),this.layout=this.formatSubExpression(e.expr1),this.layout.add(i.NO_SPACE,i.SPACE,this.showNonTabularKw(e.andKw),i.SPACE),this.layout=this.formatSubExpression(e.expr2),this.layout.add(i.NO_SPACE,i.SPACE)}formatCaseExpression(e){this.formatNode(e.caseKw),this.layout.indentation.increaseBlockLevel(),this.layout=this.formatSubExpression(e.expr),this.layout=this.formatSubExpression(e.clauses),this.layout.indentation.decreaseBlockLevel(),this.layout.add(i.NEWLINE,i.INDENT),this.formatNode(e.endKw)}formatCaseWhen(e){this.layout.add(i.NEWLINE,i.INDENT),this.formatNode(e.whenKw),this.layout=this.formatSubExpression(e.condition),this.formatNode(e.thenKw),this.layout=this.formatSubExpression(e.result)}formatCaseElse(e){this.layout.add(i.NEWLINE,i.INDENT),this.formatNode(e.elseKw),this.layout=this.formatSubExpression(e.result)}formatClause(e){this.isOnelineClause(e)?this.formatClauseInOnelineStyle(e):P(this.cfg)?this.formatClauseInTabularStyle(e):this.formatClauseInIndentedStyle(e)}isOnelineClause(e){return P(this.cfg)?this.dialectCfg.tabularOnelineClauses[e.nameKw.text]:this.dialectCfg.onelineClauses[e.nameKw.text]}formatClauseInIndentedStyle(e){this.layout.add(i.NEWLINE,i.INDENT,this.showKw(e.nameKw),i.NEWLINE),this.layout.indentation.increaseTopLevel(),this.layout.add(i.INDENT),this.layout=this.formatSubExpression(e.children),this.layout.indentation.decreaseTopLevel()}formatClauseInOnelineStyle(e){this.layout.add(i.NEWLINE,i.INDENT,this.showKw(e.nameKw),i.SPACE),this.layout=this.formatSubExpression(e.children)}formatClauseInTabularStyle(e){this.layout.add(i.NEWLINE,i.INDENT,this.showKw(e.nameKw),i.SPACE),this.layout.indentation.increaseTopLevel(),this.layout=this.formatSubExpression(e.children),this.layout.indentation.decreaseTopLevel()}formatSetOperation(e){this.layout.add(i.NEWLINE,i.INDENT,this.showKw(e.nameKw),i.NEWLINE),this.layout.add(i.INDENT),this.layout=this.formatSubExpression(e.children)}formatLimitClause(e){this.withComments(e.limitKw,()=>{this.layout.add(i.NEWLINE,i.INDENT,this.showKw(e.limitKw))}),this.layout.indentation.increaseTopLevel(),P(this.cfg)?this.layout.add(i.SPACE):this.layout.add(i.NEWLINE,i.INDENT),e.offset?(this.layout=this.formatSubExpression(e.offset),this.layout.add(i.NO_SPACE,",",i.SPACE),this.layout=this.formatSubExpression(e.count)):this.layout=this.formatSubExpression(e.count),this.layout.indentation.decreaseTopLevel()}formatAllColumnsAsterisk(e){this.layout.add("*",i.SPACE)}formatLiteral(e){this.layout.add(e.text,i.SPACE)}formatIdentifier(e){this.layout.add(this.showIdentifier(e),i.SPACE)}formatParameter(e){this.layout.add(this.params.get(e),i.SPACE)}formatOperator({text:e}){e==="-"&&this.dialectCfg.identifierDashes?this.layout.add(e,i.SPACE):/^OPERATOR\s*\(/iu.test(e)?this.layout.add(e,i.SPACE):this.cfg.denseOperators||this.dialectCfg.alwaysDenseOperators.includes(e)?this.layout.add(i.NO_SPACE,e):e===":"&&this.enclosingParenthesis==="["?this.layout.add(i.NO_SPACE,e):e===":"?this.layout.add(i.NO_SPACE,e,i.SPACE):this.layout.add(e,i.SPACE)}formatComma(e){this.inline?this.layout.add(i.NO_SPACE,",",i.SPACE):this.layout.add(i.NO_SPACE,",",i.NEWLINE,i.INDENT)}withComments(e,s){this.formatComments(e.leadingComments),s(),this.formatComments(e.trailingComments)}formatComments(e){e&&e.forEach(s=>{s.type===c.line_comment?this.formatLineComment(s):this.formatBlockComment(s)})}formatLineComment(e){J(e.precedingWhitespace||"")?this.layout.add(i.NEWLINE,i.INDENT,e.text,i.MANDATORY_NEWLINE,i.INDENT):this.layout.getLayoutItems().length>0?this.layout.add(i.NO_NEWLINE,i.SPACE,e.text,i.MANDATORY_NEWLINE,i.INDENT):this.layout.add(e.text,i.MANDATORY_NEWLINE,i.INDENT)}formatBlockComment(e){e.type===c.block_comment&&this.isStandaloneBlockComment(e)?(this.splitBlockComment(e.text).forEach(s=>{this.layout.add(i.NEWLINE,i.INDENT,s)}),this.layout.add(i.NEWLINE,i.INDENT)):this.layout.add(e.text,i.SPACE)}isStandaloneBlockComment(e){return J(e.text)||J(e.precedingWhitespace||"")||this.layout.isAtStartOfLine()}isDocComment(e){let s=e.split(/\n/);return/^\/\*\*?$/.test(s[0])&&s.slice(1,s.length-1).every(r=>/^\s*\*/.test(r))&&/^\s*\*\/$/.test(D(s))}splitBlockComment(e){return this.isDocComment(e)?e.split(/\n/).map(s=>/^\s*\*/.test(s)?" "+s.replace(/^\s*/,""):s):e.split(/\n/).map(s=>s.replace(/^\s*/,""))}formatSubExpression(e,s=this.enclosingParenthesis){return new t({cfg:this.cfg,dialectCfg:this.dialectCfg,params:this.params,layout:this.layout,inline:this.inline,enclosingParenthesis:s}).format(e)}formatInlineExpression(e,s=this.enclosingParenthesis){let r=this.params.getPositionalParameterIndex();try{return new t({cfg:this.cfg,dialectCfg:this.dialectCfg,params:this.params,layout:new q(this.cfg.expressionWidth),inline:!0,enclosingParenthesis:s}).format(e)}catch(E){if(E instanceof W){this.params.setPositionalParameterIndex(r);return}else throw E}}formatKeywordNode(e){switch(e.tokenType){case a.RESERVED_JOIN:return this.formatJoin(e);case a.AND:case a.OR:case a.XOR:return this.formatLogicalOperator(e);default:return this.formatKeyword(e)}}formatJoin(e){P(this.cfg)?(this.layout.indentation.decreaseTopLevel(),this.layout.add(i.NEWLINE,i.INDENT,this.showKw(e),i.SPACE),this.layout.indentation.increaseTopLevel()):this.layout.add(i.NEWLINE,i.INDENT,this.showKw(e),i.SPACE)}formatKeyword(e){this.layout.add(this.showKw(e),i.SPACE)}formatLogicalOperator(e){this.cfg.logicalOperatorNewline==="before"?P(this.cfg)?(this.layout.indentation.decreaseTopLevel(),this.layout.add(i.NEWLINE,i.INDENT,this.showKw(e),i.SPACE),this.layout.indentation.increaseTopLevel()):this.layout.add(i.NEWLINE,i.INDENT,this.showKw(e),i.SPACE):this.layout.add(this.showKw(e),i.NEWLINE,i.INDENT)}formatDataType(e){this.layout.add(this.showDataType(e),i.SPACE)}showKw(e){return _e(e.tokenType)?ae(this.showNonTabularKw(e),this.cfg.indentStyle):this.showNonTabularKw(e)}showNonTabularKw(e){switch(this.cfg.keywordCase){case"preserve":return B(e.raw);case"upper":return e.text;case"lower":return e.text.toLowerCase()}}showFunctionKw(e){return _e(e.tokenType)?ae(this.showNonTabularFunctionKw(e),this.cfg.indentStyle):this.showNonTabularFunctionKw(e)}showNonTabularFunctionKw(e){switch(this.cfg.functionCase){case"preserve":return B(e.raw);case"upper":return e.text;case"lower":return e.text.toLowerCase()}}showIdentifier(e){if(e.quoted)return e.text;switch(this.cfg.identifierCase){case"preserve":return e.text;case"upper":return e.text.toUpperCase();case"lower":return e.text.toLowerCase()}}showDataType(e){switch(this.cfg.dataTypeCase){case"preserve":return B(e.raw);case"upper":return e.text;case"lower":return e.text.toLowerCase()}}};var j=class{constructor(e,s){this.dialect=e,this.cfg=s,this.params=new k(this.cfg.params)}format(e){let s=this.parse(e);return this.formatAst(s).trimEnd()}parse(e){return je(this.dialect.tokenizer).parse(e,this.cfg.paramTypes||{})}formatAst(e){return e.map(s=>this.formatStatement(s)).join(`
`.repeat(this.cfg.linesBetweenQueries+1))}formatStatement(e){let s=new X({cfg:this.cfg,dialectCfg:this.dialect.formatOptions,params:this.params,layout:new $(new v(Ve(this.cfg)))}).format(e.children);return e.hasSemicolon&&(this.cfg.newlineBeforeSemicolon?s.add(i.NEWLINE,";"):s.add(i.NO_NEWLINE,";")),s.toString()}};var Y=class extends Error{};function Qe(t){let e=["multilineLists","newlineBeforeOpenParen","newlineBeforeCloseParen","aliasAs","commaPosition","tabulateAlias"];for(let s of e)if(s in t)throw new Y(`${s} config is no more supported.`);if(t.expressionWidth<=0)throw new Y(`expressionWidth config must be positive number. Received ${t.expressionWidth} instead.`);if(t.params&&!kt(t.params)&&console.warn('WARNING: All "params" option values should be strings.'),t.paramTypes&&!qt(t.paramTypes))throw new Y("Empty regex given in custom paramTypes. That would result in matching infinite amount of parameters.");return t}function kt(t){return(t instanceof Array?t:Object.values(t)).every(s=>typeof s=="string")}function qt(t){return t.custom&&Array.isArray(t.custom)?t.custom.every(e=>e.regex!==""):!0}var Xt=function(t,e){var s={};for(var r in t)Object.prototype.hasOwnProperty.call(t,r)&&e.indexOf(r)<0&&(s[r]=t[r]);if(t!=null&&typeof Object.getOwnPropertySymbols=="function")for(var E=0,r=Object.getOwnPropertySymbols(t);E<r.length;E++)e.indexOf(r[E])<0&&Object.prototype.propertyIsEnumerable.call(t,r[E])&&(s[r[E]]=t[r[E]]);return s},jt={bigquery:"bigquery",clickhouse:"clickhouse",db2:"db2",db2i:"db2i",duckdb:"duckdb",hive:"hive",mariadb:"mariadb",mysql:"mysql",n1ql:"n1ql",plsql:"plsql",postgresql:"postgresql",redshift:"redshift",spark:"spark",sqlite:"sqlite",sql:"sql",tidb:"tidb",trino:"trino",transactsql:"transactsql",tsql:"transactsql",singlestoredb:"singlestoredb",snowflake:"snowflake"},Qt=Object.keys(jt),zt={tabWidth:2,useTabs:!1,keywordCase:"preserve",identifierCase:"preserve",dataTypeCase:"preserve",functionCase:"preserve",indentStyle:"standard",logicalOperatorNewline:"before",expressionWidth:50,linesBetweenQueries:1,denseOperators:!1,newlineBeforeSemicolon:!1};var Se=(t,e)=>{var{dialect:s}=e,r=Xt(e,["dialect"]);if(typeof t!="string")throw new Error("Invalid query argument. Expected string, instead got "+typeof t);let E=Qe(Object.assign(Object.assign({},zt),r));return new j(Be(s),E).format(t)};return nt(Zt);})();

        const STORAGE_KEY = 'sqlformat_state_v2';
        const THEME_KEY = 'sqlformat_theme_v1';
        const DICT_STORAGE_KEY = 'sqlformat_dict_v1';
        const HL_MAX_CHARS = 100000;

        // ==========================================
        // Oracle 9i 전용 방언 구성 (sql-formatter plsql 기반)
        // ==========================================
        const ORACLE9I_NILADIC = new Set([
            'SYSDATE', 'SYSTIMESTAMP', 'CURRENT_DATE', 'CURRENT_TIMESTAMP',
            'USER', 'UID', 'DBTIMEZONE', 'SESSIONTIMEZONE'
        ]);
        const ORACLE9I_EXTRA_KW = [
            'SYSDATE', 'SYSTIMESTAMP', 'CURRENT_DATE', 'CURRENT_TIMESTAMP',
            'USER', 'UID', 'DBTIMEZONE', 'SESSIONTIMEZONE',
            'ROWNUM', 'ROWID', 'LEVEL', 'CURRVAL', 'NEXTVAL', 'DUAL', 'OVER', 'SIBLINGS',
            'REPLACE', 'PROCEDURE', 'FUNCTION', 'PACKAGE', 'BODY', 'TRIGGER', 'DECLARE',
            'BEGIN', 'END', 'IS', 'AS', 'IN', 'OUT', 'NOCOPY', 'RETURN', 'DEFAULT',
            'CURSOR', 'OPEN', 'FETCH', 'CLOSE', 'FOR', 'WHILE', 'LOOP', 'EXIT', 'CONTINUE',
            'IF', 'ELSIF', 'ELSE', 'THEN', 'CASE', 'WHEN', 'EXCEPTION', 'RAISE', 'PRAGMA',
            'AUTONOMOUS_TRANSACTION', 'EXCEPTION_INIT', 'RESTRICT_REFERENCES', 'SERIALLY_REUSABLE',
            'RECORD', 'SUBTYPE', 'CONSTANT', 'BULK', 'COLLECT', 'FORALL', 'SAVEPOINT',
            'COMMIT', 'ROLLBACK', 'EXECUTE', 'IMMEDIATE', 'USING', 'RETURNING', 'INTO',
            'CALL', 'PIPELINED', 'PIPE', 'ROW', 'DETERMINISTIC', 'AUTHID', 'CURRENT_USER',
            'DEFINER', 'TRUE', 'FALSE', 'SQL', 'GOTO', 'BEFORE', 'AFTER', 'INSTEAD', 'EACH',
            'REFERENCING', 'OLD', 'NEW', 'REVERSE', 'LIMIT', 'EXTEND', 'DELETE', 'TYPE', 'OBJECT'
        ];
        const PLSQL_EXCEPTIONS = new Set([
            'NO_DATA_FOUND', 'TOO_MANY_ROWS', 'DUP_VAL_ON_INDEX', 'ZERO_DIVIDE', 'VALUE_ERROR',
            'INVALID_NUMBER', 'INVALID_CURSOR', 'CURSOR_ALREADY_OPEN', 'ACCESS_INTO_NULL',
            'CASE_NOT_FOUND', 'COLLECTION_IS_NULL', 'SUBSCRIPT_BEYOND_COUNT',
            'SUBSCRIPT_OUTSIDE_LIMIT', 'STORAGE_ERROR', 'PROGRAM_ERROR', 'TIMEOUT_ON_RESOURCE',
            'LOGIN_DENIED', 'NOT_LOGGED_ON', 'SELF_IS_NULL', 'ROWTYPE_MISMATCH', 'OTHERS'
        ]);
        const PLSQL_BUILTINS = new Set([
            'SQLCODE', 'SQLERRM', 'RAISE_APPLICATION_ERROR',
            'DBMS_OUTPUT', 'PUT_LINE', 'PUT', 'NEW_LINE',
            'DBMS_SQL', 'DBMS_LOB', 'DBMS_JOB', 'DBMS_LOCK', 'DBMS_UTILITY', 'DBMS_RANDOM',
            'UTL_FILE', 'UTL_HTTP', 'UTL_RAW'
        ]);
        const PLSQL_ATTRS = new Set([
            'TYPE', 'ROWTYPE', 'FOUND', 'NOTFOUND', 'ISOPEN', 'ROWCOUNT',
            'BULK_ROWCOUNT', 'BULK_EXCEPTIONS'
        ]);
        const ORACLE9I_EXTRA_FN = [
            'NVL', 'NVL2', 'DECODE', 'COALESCE', 'NULLIF',
            'TO_DATE', 'TO_CHAR', 'TO_NUMBER', 'TO_TIMESTAMP', 'TO_CLOB', 'TO_LOB',
            'SUBSTR', 'SUBSTRB', 'INSTR', 'INSTRB', 'LENGTH', 'LENGTHB',
            'LPAD', 'RPAD', 'LTRIM', 'RTRIM', 'TRIM', 'REPLACE', 'TRANSLATE',
            'TRUNC', 'ROUND', 'CEIL', 'FLOOR', 'MOD', 'ABS', 'SIGN', 'POWER', 'SQRT',
            'ADD_MONTHS', 'MONTHS_BETWEEN', 'LAST_DAY', 'NEXT_DAY',
            'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'STDDEV', 'VARIANCE',
            'ROW_NUMBER', 'RANK', 'DENSE_RANK', 'LAG', 'LEAD', 'FIRST_VALUE', 'LAST_VALUE',
            'GREATEST', 'LEAST', 'UPPER', 'LOWER', 'INITCAP', 'CONCAT', 'CHR', 'ASCII',
            'CAST', 'EXTRACT', 'USERENV', 'SYS_CONTEXT', 'SYS_GUID', 'DUMP', 'VSIZE', 'HEXTORAW', 'RAWTOHEX',
            'RAISE_APPLICATION_ERROR', 'PUT_LINE'
        ];
        const ORACLE9I_EXTRA_TYPES = [
            'VARCHAR2', 'NVARCHAR2', 'VARCHAR', 'CHAR', 'NCHAR', 'NUMBER', 'INTEGER', 'INT',
            'SMALLINT', 'DECIMAL', 'FLOAT', 'BINARY_INTEGER', 'PLS_INTEGER', 'POSITIVE', 'NATURAL',
            'DATE', 'TIMESTAMP', 'INTERVAL', 'CLOB', 'NCLOB', 'BLOB', 'BFILE', 'LONG', 'RAW',
            'ROWID', 'UROWID', 'BOOLEAN', 'SYS_REFCURSOR', 'REF', 'CURSOR', 'XMLTYPE'
        ];

        const PLSQL_TOK = __SQLF.plsql.tokenizerOptions;
        const ORACLE9I_DIALECT = {
            name: 'oracle9i',
            tokenizerOptions: Object.assign({}, PLSQL_TOK, {
                reservedKeywords: Array.from(new Set(PLSQL_TOK.reservedKeywords.concat(ORACLE9I_EXTRA_KW))),
                reservedFunctionNames: Array.from(new Set(
                    PLSQL_TOK.reservedFunctionNames.filter(fn => !ORACLE9I_NILADIC.has(fn.toUpperCase())).concat(ORACLE9I_EXTRA_FN)
                )),
                reservedDataTypes: Array.from(new Set(PLSQL_TOK.reservedDataTypes.concat(ORACLE9I_EXTRA_TYPES)))
            }),
            formatOptions: __SQLF.plsql.formatOptions
        };

        // 구문 강조용 Oracle 9i 토큰 사전 (방언 정의에서 자동 파생)
        const HL_KW = new Set();
        const addWords = (arr, target) => {
            (arr || []).forEach((item) => {
                String(item).toUpperCase().split(/\s+/).forEach((w) => {
                    if (/^[A-Z_][A-Z0-9_$#]*$/.test(w)) target.add(w);
                });
            });
        };
        addWords(ORACLE9I_DIALECT.tokenizerOptions.reservedKeywords, HL_KW);
        addWords(ORACLE9I_DIALECT.tokenizerOptions.reservedSelect, HL_KW);
        addWords(ORACLE9I_DIALECT.tokenizerOptions.reservedClauses, HL_KW);
        addWords(ORACLE9I_DIALECT.tokenizerOptions.reservedSetOperations, HL_KW);
        addWords(ORACLE9I_DIALECT.tokenizerOptions.reservedJoins, HL_KW);
        addWords(ORACLE9I_DIALECT.tokenizerOptions.reservedKeywordPhrases, HL_KW);
        ['CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'AND', 'OR', 'NOT', 'BETWEEN', 'IN', 'IS', 'NULL', 'LIKE', 'EXISTS', 'AS', 'ON', 'BY', 'ASC', 'DESC'].forEach(w => HL_KW.add(w));

        const HL_TYPES = new Set();
        addWords(ORACLE9I_DIALECT.tokenizerOptions.reservedDataTypes, HL_TYPES);
        addWords(ORACLE9I_DIALECT.tokenizerOptions.reservedDataTypePhrases, HL_TYPES);
        // 키워드와 겹치는 일부 단어는 키워드 우선 처리
        ['CHARACTER', 'VARYING', 'PRECISION', 'DOUBLE', 'WITHOUT', 'WITH', 'TIME', 'ZONE', 'LOCAL', 'YEAR', 'MONTH', 'DAY', 'HOUR', 'MINUTE', 'SECOND', 'TO', 'NATIONAL', 'SET', 'CURSOR', 'REF'].forEach(w => HL_TYPES.delete(w));

        const HL_FNS = new Set();
        addWords(ORACLE9I_DIALECT.tokenizerOptions.reservedFunctionNames, HL_FNS);
        // 괄호 앞에 와도 함수가 아닌 절/연산 키워드 제외
        ['IN', 'EXISTS', 'VALUES', 'SELECT', 'AND', 'OR', 'NOT', 'ON', 'AS', 'USING', 'FROM', 'WHERE', 'WHEN', 'THEN', 'ELSE', 'CASE', 'OVER', 'SET', 'INTO', 'TABLE', 'INSERT', 'UPDATE', 'DELETE', 'IF', 'ELSIF', 'WHILE', 'RETURN', 'CALL', 'PROCEDURE', 'FUNCTION'].forEach(w => HL_FNS.delete(w));

        const SPACE_BEFORE_PAREN = new Set((
            'IN EXISTS AND OR NOT ON AS USING VALUES FROM JOIN WHERE SELECT UNION ALL ANY SOME SET WHEN THEN ELSE CASE HAVING ' +
            'BETWEEN INTO LIKE IS BY WITH OVER DISTINCT UNIQUE UPDATE INSERT MINUS INTERSECT EXCEPT RETURN END PRIOR TABLE KEY REFERENCES ' +
            'CHECK INDEX IF ELSIF WHILE PROCEDURE FUNCTION'
        ).split(/\s+/));
        const UNARY_AFTER = new Set((
            'SELECT WHERE AND OR NOT WHEN THEN ELSE BETWEEN IN VALUES SET ON BY HAVING CASE LIKE IS RETURN DISTINCT IF ELSIF WHILE'
        ).split(/\s+/));
        const STAR_AFTER = new Set(['SELECT', 'DISTINCT', 'UNIQUE', 'ALL']);

        const SAMPLE_SQL = [
            "select /*+ INDEX(a IDX_MEMBER_01) */ a.member_id,a.member_nm,nvl(b.dept_nm,'미지정') as dept_nm,decode(a.use_yn,'Y','사용','N','미사용','확인필요') use_nm,count(*) over(partition by a.dept_id) cnt from tb_member a,tb_dept b where a.dept_id=b.dept_id(+) and a.reg_dt between to_date('20240101','YYYYMMDD') and sysdate and rownum<=100 and a.member_id in (select member_id from tb_order where order_amt>1000 and status='OK') /* 주문 이력 보유 회원 */ order by a.member_nm desc;",
            "select lpad(' ', (level - 1) * 2) || dept_nm as tree_nm, dept_id, parent_dept_id from tb_dept start with parent_dept_id is null connect by prior dept_id = parent_dept_id order siblings by sort_ord;",
            "create or replace function fn_get_dept_name (p_dept_id in tb_dept.dept_id%type) return varchar2 is v_dept_nm tb_dept.dept_nm%type; begin select dept_nm into v_dept_nm from tb_dept where dept_id = p_dept_id; return nvl(v_dept_nm, '미지정'); exception when no_data_found then return '미지정'; when too_many_rows then return '중복'; end fn_get_dept_name;\n/",
            "create or replace procedure sp_update_member_status (p_dept_id in tb_member.dept_id%type, p_use_yn in varchar2 default 'N', p_out_cnt out number) is v_cnt number := 0; cursor c_mem is select member_id, member_nm from tb_member where dept_id = p_dept_id and use_yn <> p_use_yn; begin for rec in c_mem loop if rec.member_id is not null then update tb_member set use_yn = p_use_yn, upd_dt = sysdate where member_id = rec.member_id; v_cnt := v_cnt + sql%rowcount; elsif p_use_yn = 'Y' then null; else v_cnt := v_cnt; end if; end loop; p_out_cnt := v_cnt; commit; exception when others then rollback; raise_application_error(-20001, sqlerrm); end sp_update_member_status;\n/",
            "<select id=\"selectMemberList\" resultType=\"map\">select m.member_id, m.member_nm, fn_get_dept_name(m.dept_id) as dept_nm from tb_member m <where> <if test=\"deptId != null\"> and m.dept_id = #{deptId} </if> <if test=\"keyword != null and keyword != ''\"> and m.member_nm like '%' || #{keyword} || '%' </if> </where> order by m.member_nm</select>",
            "<select id=\"callUpdateMemberStatus\" statementType=\"CALLABLE\">{ call sp_update_member_status(#{deptId, mode=IN, jdbcType=VARCHAR}, #{useYn, mode=IN, jdbcType=VARCHAR}, #{outCnt, mode=OUT, jdbcType=NUMERIC}) }</select>"
        ].join('\n\n');

        function makeSheet(name, input, binds) {
            return {
                id: 'sh_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
                name: name || '시트 1',
                input: typeof input === 'string' ? input : '',
                binds: binds && typeof binds === 'object' ? Object.assign({}, binds) : {}
            };
        }

        const initialSheet = makeSheet('시트 1', '');
        const state = {
            input: '',
            mode: 'format',
            kwCase: 'upper',
            indent: '4',
            indentStyle: 'standard',
            andOrPos: 'before',
            keepComments: true,
            highlight: true,
            auto: true,
            sheets: [initialSheet],
            activeSheetId: initialSheet.id
        };

        function getActiveSheet() {
            if (!Array.isArray(state.sheets) || !state.sheets.length) {
                const sh = makeSheet('시트 1', state.input || '');
                state.sheets = [sh];
                state.activeSheetId = sh.id;
            }
            return state.sheets.find((s) => s.id === state.activeSheetId) || state.sheets[0];
        }

        function syncBindMapFromSheet(sh) {
            bindValues.clear();
            const b = sh && sh.binds && typeof sh.binds === 'object' ? sh.binds : null;
            if (!b) return;
            Object.keys(b).forEach((k) => {
                if (b[k]) bindValues.set(k, String(b[k]));
            });
        }

        function saveBindMapToSheet(sh) {
            if (!sh) return;
            const obj = {};
            bindValues.forEach((v, k) => { if (v) obj[k] = v; });
            sh.binds = obj;
        }

        function serializeState() {
            const cur = getActiveSheet();
            if (cur) {
                cur.input = state.input;
                saveBindMapToSheet(cur);
            }
            return {
                kwCase: state.kwCase,
                indent: state.indent,
                indentStyle: state.indentStyle,
                keepComments: state.keepComments,
                activeSheetId: state.activeSheetId,
                sheets: state.sheets.map((s) => ({
                    id: s.id,
                    name: s.name,
                    input: s.input,
                    binds: s.binds && typeof s.binds === 'object' ? s.binds : {}
                }))
            };
        }

        // ==========================================
        // 경량 토크나이저 (분석 / 압축 / 구문강조 / 전·후처리 공용)
        // ==========================================
        const TAG_RE = /<\/?(?:if|choose|when|otherwise|where|set|foreach|trim|include|bind|selectKey|sql|select|insert|update|delete|mapper)\b(?:"[^"]*"|'[^']*'|[^>"'])*>/y;
        const CDATA_RE = /<!\[CDATA\[|\]\]>/y;
        const NUM_RE = /\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
        const WORD_RE = /[A-Za-z_\u0080-\uFFFF](?:[A-Za-z0-9_\u0080-\uFFFF]|[$#](?!\{))*/y;
        const MB_PARAM_RE = /[#$]\{[^}]*\}/y;
        const BIND_RE = /:(?:[A-Za-z_][A-Za-z0-9_]*|\d+)/y;
        const SUBVAR_RE = /&&?[A-Za-z_][A-Za-z0-9_$#]*\.?/y;
        const LABEL_RE = /<<\s*[A-Za-z_][A-Za-z0-9_$#]*\s*>>/y;
        const ATTR_RE = /%[A-Za-z_][A-Za-z0-9_]*/y;
        const OPS2 = ['<>', '<=', '>=', '!=', '||', ':=', '=>', '**', '^=', '~=', '..'];

        function scanSingleQuote(sql, start) {
            let j = start + 1;
            const n = sql.length;
            while (j < n) {
                if (sql[j] === "'") {
                    if (sql[j + 1] === "'") { j += 2; continue; }
                    return { end: j + 1, closed: true };
                }
                j++;
            }
            return { end: n, closed: false };
        }

        function scanQQuote(sql, start) {
            const n = sql.length;
            if (start + 3 >= n) return null;
            const ch = sql[start];
            let qPos = start;
            if ((ch === 'n' || ch === 'N') && (sql[start + 1] === 'q' || sql[start + 1] === 'Q') && sql[start + 2] === "'") {
                qPos = start + 1;
            } else if ((ch === 'q' || ch === 'Q') && sql[start + 1] === "'") {
                qPos = start;
            } else {
                return null;
            }
            const open = sql[qPos + 2];
            if (!open || /\s/.test(open)) return null;
            const pair = { '[': ']', '(': ')', '{': '}', '<': '>' };
            const close = pair[open] || open;
            const closeIdx = sql.indexOf(close + "'", qPos + 3);
            if (closeIdx < 0) return { end: n, closed: false };
            return { end: closeIdx + 2, closed: true };
        }

        function tokenize(sql) {
            const tokens = [];
            const warnings = [];
            const n = sql.length;
            let i = 0;
            let ws = false;

            function push(type, text, extra) {
                const tok = { type, text, start: i, end: i + text.length, ws };
                if (extra) Object.assign(tok, extra);
                tokens.push(tok);
                ws = false;
            }

            while (i < n) {
                const ch = sql[i];
                if (/\s/.test(ch)) {
                    ws = true;
                    i++;
                    continue;
                }
                if (ch === '-' && sql[i + 1] === '-') {
                    let j = sql.indexOf('\n', i + 2);
                    if (j < 0) j = n;
                    push('lc', sql.slice(i, j));
                    i = j;
                    continue;
                }
                if (ch === '/' && sql[i + 1] === '*') {
                    let j = sql.indexOf('*/', i + 2);
                    const closed = j >= 0;
                    const end = closed ? j + 2 : n;
                    if (!closed) warnings.push('닫히지 않은 블록 주석(/* ... */)이 있습니다.');
                    const text = sql.slice(i, end);
                    push('bc', text, { hint: /^\s*\/\*\+/.test(text) });
                    i = end;
                    continue;
                }
                if (ch === '<' && sql[i + 1] === '!') {
                    CDATA_RE.lastIndex = i;
                    const m = CDATA_RE.exec(sql);
                    if (m) { push('cdata', m[0]); i = CDATA_RE.lastIndex; continue; }
                }
                if (ch === ']' && sql[i + 1] === ']' && sql[i + 2] === '>') {
                    push('cdata', ']]>');
                    i += 3;
                    continue;
                }
                if (ch === '<' && sql[i + 1] === '<') {
                    LABEL_RE.lastIndex = i;
                    const m = LABEL_RE.exec(sql);
                    if (m) { push('label', m[0]); i = LABEL_RE.lastIndex; continue; }
                }
                if (ch === '<') {
                    TAG_RE.lastIndex = i;
                    const m = TAG_RE.exec(sql);
                    if (m) {
                        const txt = m[0];
                        push('tag', txt, { closing: txt[1] === '/', selfClose: /\/\s*>$/.test(txt) });
                        i = TAG_RE.lastIndex;
                        continue;
                    }
                }
                if (ch === '%') {
                    ATTR_RE.lastIndex = i;
                    const m = ATTR_RE.exec(sql);
                    if (m && PLSQL_ATTRS.has(m[0].slice(1).toUpperCase())) {
                        push('attr', m[0], { up: m[0].toUpperCase() });
                        i = ATTR_RE.lastIndex;
                        continue;
                    }
                }
                if (ch === '(' && sql[i + 1] === '+' && sql[i + 2] === ')') {
                    push('oj', '(+)');
                    i += 3;
                    continue;
                }
                // Oracle q-quote / N'...'
                if (ch === 'q' || ch === 'Q' || ch === 'n' || ch === 'N') {
                    const qm = scanQQuote(sql, i);
                    if (qm) {
                        if (!qm.closed) warnings.push("닫히지 않은 인용 문자열(q'...')이 있습니다.");
                        push('str', sql.slice(i, qm.end));
                        i = qm.end;
                        continue;
                    }
                    if ((ch === 'n' || ch === 'N') && sql[i + 1] === "'") {
                        const sm = scanSingleQuote(sql, i + 1);
                        if (!sm.closed) warnings.push("닫히지 않은 문자열('...')이 있습니다.");
                        push('str', sql.slice(i, sm.end));
                        i = sm.end;
                        continue;
                    }
                }
                if (ch === "'") {
                    const sm = scanSingleQuote(sql, i);
                    if (!sm.closed) warnings.push("닫히지 않은 문자열('...')이 있습니다.");
                    push('str', sql.slice(i, sm.end));
                    i = sm.end;
                    continue;
                }
                if (ch === '"') {
                    let j = i + 1;
                    let closed = false;
                    while (j < n) {
                        if (sql[j] === '"') {
                            if (sql[j + 1] === '"') { j += 2; continue; }
                            j++;
                            closed = true;
                            break;
                        }
                        j++;
                    }
                    if (!closed) warnings.push('닫히지 않은 식별자("...")가 있습니다.');
                    push('qid', sql.slice(i, j));
                    i = j;
                    continue;
                }
                if ((ch === '#' || ch === '$') && sql[i + 1] === '{') {
                    MB_PARAM_RE.lastIndex = i;
                    const m = MB_PARAM_RE.exec(sql);
                    if (m) { push('param', m[0]); i = MB_PARAM_RE.lastIndex; continue; }
                }
                if (ch === ':' && sql[i + 1] !== '=') {
                    BIND_RE.lastIndex = i;
                    const m = BIND_RE.exec(sql);
                    if (m) { push('param', m[0]); i = BIND_RE.lastIndex; continue; }
                }
                if (ch === '&') {
                    SUBVAR_RE.lastIndex = i;
                    const m = SUBVAR_RE.exec(sql);
                    if (m) { push('param', m[0]); i = SUBVAR_RE.lastIndex; continue; }
                }
                if (ch === '?') {
                    push('param', '?');
                    i++;
                    continue;
                }
                if (/\d/.test(ch)) {
                    NUM_RE.lastIndex = i;
                    const m = NUM_RE.exec(sql);
                    if (m) { push('num', m[0]); i = NUM_RE.lastIndex; continue; }
                }
                WORD_RE.lastIndex = i;
                const wm = WORD_RE.exec(sql);
                if (wm) {
                    push('word', wm[0], { up: wm[0].toUpperCase() });
                    i = WORD_RE.lastIndex;
                    continue;
                }
                const two = sql.slice(i, i + 2);
                if (OPS2.indexOf(two) >= 0) {
                    push('op', two);
                    i += 2;
                    continue;
                }
                if ('(),;.{}'.indexOf(ch) >= 0) {
                    push('punct', ch);
                    i++;
                    continue;
                }
                if ('=+-*/<>|!~^%@'.indexOf(ch) >= 0) {
                    push('op', ch);
                    i++;
                    continue;
                }
                push('other', ch);
                i++;
            }

            for (let k = 0; k < tokens.length; k++) {
                const t = tokens[k];
                if (t.type !== 'op') continue;
                if (t.text !== '+' && t.text !== '-' && t.text !== '*') { t.kind = 'binary'; continue; }
                let prev = null;
                for (let q = k - 1; q >= 0; q--) {
                    if (tokens[q].type !== 'lc' && tokens[q].type !== 'bc') { prev = tokens[q]; break; }
                }
                if (t.text === '*') {
                    const star = !prev ||
                        (prev.type === 'punct' && (prev.text === '(' || prev.text === ',' || prev.text === '.')) ||
                        (prev.type === 'word' && STAR_AFTER.has(prev.up));
                    t.kind = star ? 'star' : 'binary';
                } else {
                    const operand = prev && (
                        (prev.type === 'word' && !UNARY_AFTER.has(prev.up)) ||
                        prev.type === 'num' || prev.type === 'str' || prev.type === 'qid' || prev.type === 'param' ||
                        prev.type === 'oj' || prev.type === 'cdata' || prev.type === 'attr' ||
                        (prev.type === 'punct' && prev.text === ')')
                    );
                    t.kind = operand ? 'binary' : 'unary';
                }
            }
            return { tokens, warnings };
        }

        function createLineOf(text) {
            const lineStarts = [0];
            for (let i = 0; i < text.length; i++) {
                if (text[i] === '\n') lineStarts.push(i + 1);
            }
            return (pos) => {
                let lo = 0, hi = lineStarts.length - 1;
                while (lo <= hi) {
                    const mid = (lo + hi) >> 1;
                    if (lineStarts[mid] <= pos) lo = mid + 1;
                    else hi = mid - 1;
                }
                return Math.max(0, hi);
            };
        }

        function splitStatements(tokens) {
            const out = [];
            let cur = [];
            let depth = 0;
            tokens.forEach((t) => {
                if (t.type === 'punct' && t.text === '(') depth++;
                if (t.type === 'punct' && t.text === ')') depth = Math.max(0, depth - 1);
                cur.push(t);
                if (t.type === 'punct' && t.text === ';' && depth === 0) {
                    out.push(cur);
                    cur = [];
                }
            });
            if (cur.length) out.push(cur);
            return out;
        }

        // ==========================================
        // 실시간 SQL 구문 강조 (손실 없는 문자 보존 토크나이저)
        // ==========================================
        function highlightSqlLines(sql, opts) {
            if (!sql) return [];
            const cfg = opts || {};
            const colorize = cfg.colorize !== false;
            const tagParens = Boolean(cfg.tagParens);
            const dictOffsets = cfg.dictOffsets instanceof Set ? cfg.dictOffsets : null;
            const n = sql.length;
            const lines = [[]];
            const parenStack = [];
            let nextParenId = 0;
            let i = 0;

            const pushRaw = (text) => {
                const parts = text.split('\n');
                for (let k = 0; k < parts.length; k++) {
                    if (k > 0) lines.push([]);
                    if (parts[k]) lines[lines.length - 1].push(parts[k]);
                }
            };
            const emit = (cls, text) => {
                const useCls = colorize ? cls : '';
                const parts = text.split('\n');
                for (let k = 0; k < parts.length; k++) {
                    if (k > 0) lines.push([]);
                    if (parts[k]) {
                        lines[lines.length - 1].push(
                            useCls ? '<span class="' + useCls + '">' + escapeHtml(parts[k]) + '</span>' : escapeHtml(parts[k])
                        );
                    }
                }
            };

            while (i < n) {
                const ch = sql[i];
                if (/\s/.test(ch)) {
                    let j = i + 1;
                    while (j < n && /\s/.test(sql[j])) j++;
                    pushRaw(sql.slice(i, j));
                    i = j;
                    continue;
                }
                if (ch === '-' && sql[i + 1] === '-') {
                    let j = sql.indexOf('\n', i + 2);
                    if (j < 0) j = n;
                    emit('tok-cmt', sql.slice(i, j));
                    i = j;
                    continue;
                }
                if (ch === '/' && sql[i + 1] === '*') {
                    let j = sql.indexOf('*/', i + 2);
                    const end = j >= 0 ? j + 2 : n;
                    const txt = sql.slice(i, end);
                    const cls = (dictOffsets && dictOffsets.has(i))
                        ? 'tok-dict'
                        : (/^\s*\/\*\+/.test(txt) ? 'tok-hint' : 'tok-cmt');
                    emit(cls, txt);
                    i = end;
                    continue;
                }
                if (ch === '<' && sql[i + 1] === '!') {
                    CDATA_RE.lastIndex = i;
                    const m = CDATA_RE.exec(sql);
                    if (m) { emit('tok-tag', m[0]); i = CDATA_RE.lastIndex; continue; }
                }
                if (ch === ']' && sql[i + 1] === ']' && sql[i + 2] === '>') {
                    emit('tok-tag', ']]>');
                    i += 3;
                    continue;
                }
                if (ch === '<' && sql[i + 1] === '<') {
                    LABEL_RE.lastIndex = i;
                    const m = LABEL_RE.exec(sql);
                    if (m) { emit('tok-label', m[0]); i = LABEL_RE.lastIndex; continue; }
                }
                if (ch === '<') {
                    TAG_RE.lastIndex = i;
                    const m = TAG_RE.exec(sql);
                    if (m) { emit('tok-tag', m[0]); i = TAG_RE.lastIndex; continue; }
                }
                if (ch === '%') {
                    ATTR_RE.lastIndex = i;
                    const m = ATTR_RE.exec(sql);
                    if (m && PLSQL_ATTRS.has(m[0].slice(1).toUpperCase())) {
                        emit('tok-attr', m[0]);
                        i = ATTR_RE.lastIndex;
                        continue;
                    }
                }
                if (ch === '(' && sql[i + 1] === '+' && sql[i + 2] === ')') {
                    emit('tok-oj', '(+)');
                    i += 3;
                    continue;
                }
                if (ch === 'q' || ch === 'Q' || ch === 'n' || ch === 'N') {
                    const qm = scanQQuote(sql, i);
                    if (qm) { emit('tok-str', sql.slice(i, qm.end)); i = qm.end; continue; }
                    if ((ch === 'n' || ch === 'N') && sql[i + 1] === "'") {
                        const sm = scanSingleQuote(sql, i + 1);
                        emit('tok-str', sql.slice(i, sm.end));
                        i = sm.end;
                        continue;
                    }
                }
                if (ch === "'") {
                    const sm = scanSingleQuote(sql, i);
                    emit('tok-str', sql.slice(i, sm.end));
                    i = sm.end;
                    continue;
                }
                if (ch === '"') {
                    let j = i + 1;
                    while (j < n) {
                        if (sql[j] === '"') {
                            if (sql[j + 1] === '"') { j += 2; continue; }
                            j++;
                            break;
                        }
                        j++;
                    }
                    emit('tok-qid', sql.slice(i, j));
                    i = j;
                    continue;
                }
                if ((ch === '#' || ch === '$') && sql[i + 1] === '{') {
                    MB_PARAM_RE.lastIndex = i;
                    const m = MB_PARAM_RE.exec(sql);
                    if (m) { emit('tok-param', m[0]); i = MB_PARAM_RE.lastIndex; continue; }
                }
                if (ch === ':' && sql[i + 1] !== '=') {
                    BIND_RE.lastIndex = i;
                    const m = BIND_RE.exec(sql);
                    if (m) { emit('tok-param', m[0]); i = BIND_RE.lastIndex; continue; }
                }
                if (ch === '&') {
                    SUBVAR_RE.lastIndex = i;
                    const m = SUBVAR_RE.exec(sql);
                    if (m) { emit('tok-param', m[0]); i = SUBVAR_RE.lastIndex; continue; }
                }
                if (/\d/.test(ch)) {
                    NUM_RE.lastIndex = i;
                    const m = NUM_RE.exec(sql);
                    if (m) { emit('tok-num', m[0]); i = NUM_RE.lastIndex; continue; }
                }
                WORD_RE.lastIndex = i;
                const wm = WORD_RE.exec(sql);
                if (wm) {
                    const word = wm[0];
                    const up = word.toUpperCase();
                    const endIdx = WORD_RE.lastIndex;
                    let look = endIdx;
                    while (look < n && (sql[look] === ' ' || sql[look] === '\t')) look++;
                    const isCall = sql[look] === '(';
                    if (PLSQL_EXCEPTIONS.has(up)) {
                        emit('tok-exc', word);
                    } else if (PLSQL_BUILTINS.has(up)) {
                        emit('tok-fn', word);
                    } else if (isCall && HL_FNS.has(up)) {
                        emit('tok-fn', word);
                    } else if (HL_TYPES.has(up)) {
                        emit('tok-type', word);
                    } else if (HL_KW.has(up)) {
                        emit('tok-kw', word);
                    } else {
                        emit('', word);
                    }
                    i = endIdx;
                    continue;
                }
                const two = sql.slice(i, i + 2);
                if (OPS2.indexOf(two) >= 0) {
                    emit('tok-op', two);
                    i += 2;
                    continue;
                }
                if ('=+-*/<>|!~^%@'.indexOf(ch) >= 0) {
                    emit('tok-op', ch);
                    i++;
                    continue;
                }
                if (tagParens && (ch === '(' || ch === ')')) {
                    const curLine = lines[lines.length - 1];
                    if (ch === '(') {
                        const pid = ++nextParenId;
                        const slotIdx = curLine.length;
                        curLine.push('(');
                        parenStack.push({ id: pid, lineIdx: lines.length - 1, slotIdx });
                    } else if (parenStack.length > 0) {
                        const open = parenStack.pop();
                        lines[open.lineIdx][open.slotIdx] = '<span class="tok-paren" data-paren-id="p' + open.id + '">(</span>';
                        curLine.push('<span class="tok-paren" data-paren-id="p' + open.id + '">)</span>');
                    } else {
                        curLine.push('<span class="tok-paren paren-unmatched" data-paren-unmatched="1">)</span>');
                    }
                    i++;
                    continue;
                }
                emit('', ch);
                i++;
            }
            if (tagParens && parenStack.length > 0) {
                parenStack.forEach((open) => {
                    lines[open.lineIdx][open.slotIdx] = '<span class="tok-paren paren-unmatched" data-paren-unmatched="1">(</span>';
                });
            }
            return lines.map(parts => parts.join(''));
        }

        function highlightSql(sql) {
            if (!sql) return '';
            const joined = highlightSqlLines(sql).join('\n');
            return sql.endsWith('\n') ? joined + '\n' : joined;
        }

        // ==========================================
        // 공백 / 압축 유틸리티
        // ==========================================
        function spaceBefore(prev, tok) {
            if (!prev) return '';
            const ct = tok.type;
            const pt = prev.type;
            if (ct === 'attr') return '';
            if (ct === 'punct') {
                if (tok.text === ',' || tok.text === ';' || tok.text === ')' || tok.text === '.') return '';
                if (tok.text === '(') {
                    if (pt === 'word') return SPACE_BEFORE_PAREN.has(prev.up) ? ' ' : '';
                    if (pt === 'punct' && (prev.text === '(' || prev.text === '.')) return '';
                    return ' ';
                }
            }
            if (pt === 'punct' && (prev.text === '(' || prev.text === '.')) return '';
            if (ct === 'oj') return '';
            if (ct === 'op' && (tok.text === '@' || tok.text === '..')) return '';
            if (pt === 'op' && (prev.text === '@' || prev.text === '..')) return '';
            if (pt === 'op' && prev.kind === 'unary') return '';
            if (ct === 'op' && tok.kind === 'star' && pt === 'punct' && prev.text === '.') return '';
            if (ct === 'op' && tok.kind === 'star' && pt === 'punct' && prev.text === '(') return '';
            if (pt === 'op' && prev.kind === 'star' && ct === 'punct' && tok.text === ')') return '';
            return ' ';
        }

        function caseWord(tok, nextTok, o) {
            if (o.kwCase === 'keep') return tok.text;
            if (tok.type === 'attr') {
                return o.kwCase === 'upper' ? tok.up : tok.text.toLowerCase();
            }
            if (tok.type !== 'word') return tok.text;
            const up = tok.up;
            const isFunc = nextTok && nextTok.type === 'punct' && nextTok.text === '(' && HL_FNS.has(up);
            if (!HL_KW.has(up) && !HL_TYPES.has(up) && !PLSQL_EXCEPTIONS.has(up) && !PLSQL_BUILTINS.has(up) && !isFunc) return tok.text;
            return o.kwCase === 'upper' ? up : tok.text.toLowerCase();
        }

        function minifyTokens(tokens, o) {
            let out = '';
            let prev = null;
            for (let p = 0; p < tokens.length; p++) {
                const t = tokens[p];
                let text = t.text;
                if (t.type === 'lc') {
                    if (!o.keepComments) continue;
                    text = '/*' + t.text.replace(/^--/, '').replace(/\*\//g, '* /') + ' */';
                } else if (t.type === 'bc') {
                    if (!o.keepComments && !t.hint) continue;
                } else if (t.type === 'word' || t.type === 'attr') {
                    text = caseWord(t, tokens[p + 1], o);
                }
                const tok = (t.type === 'lc') ? { type: 'bc', text } : t;
                out += (out === '' ? '' : spaceBefore(prev, tok)) + text;
                prev = tok;
            }
            return out;
        }

        // ==========================================
        // sql-formatter (Oracle 9i) 전·후처리 및 실행
        // ==========================================
        function stripNonHintComments(sql) {
            const { tokens } = tokenize(sql);
            let out = '';
            let last = 0;
            for (let i = 0; i < tokens.length; i++) {
                const t = tokens[i];
                if (t.type === 'lc' || (t.type === 'bc' && !t.hint)) {
                    out += sql.slice(last, t.start);
                    out += t.type === 'lc' ? '' : ' ';
                    last = t.end;
                }
            }
            out += sql.slice(last);
            return out;
        }

        function maskMyBatis(sql) {
            const { tokens } = tokenize(sql);
            const tags = [];
            let out = '';
            let last = 0;
            for (let i = 0; i < tokens.length; i++) {
                const t = tokens[i];
                if (t.type === 'tag' || t.type === 'cdata') {
                    out += sql.slice(last, t.start);
                    const id = tags.length;
                    tags.push(t.text);
                    out += ' /*__MBTAG_' + id + '__*/ ';
                    last = t.end;
                }
            }
            out += sql.slice(last);
            return { masked: out, tags };
        }

        function normalizeOracleOuterJoin(sql) {
            const { tokens } = tokenize(sql);
            let out = '';
            let last = 0;
            for (let i = 1; i < tokens.length; i++) {
                const t = tokens[i];
                const prev = tokens[i - 1];
                if (t.type === 'oj' && (prev.type === 'word' || prev.type === 'qid')) {
                    const between = sql.slice(prev.end, t.start);
                    if (/^[ \t]+$/.test(between)) {
                        out += sql.slice(last, prev.end);
                        last = t.start;
                    }
                }
            }
            out += sql.slice(last);
            return out;
        }

        function unmaskMyBatis(sql, tags, indentUnit) {
            if (!tags.length) return sql;
            let out = sql.replace(/[ \t]*\/\*__MBTAG_(\d+)__\*\/[ \t]*/g, (m, idx, offset, full) => {
                const tag = tags[Number(idx)];
                const before = offset > 0 ? full[offset - 1] : '';
                const after = full[offset + m.length] || '';
                const prefix = (before && before !== '\n') ? '\n' : '';
                const suffix = (after && after !== '\n') ? '\n' : '';
                return prefix + tag + suffix;
            });
            const OPEN_TAG_RE = /^<(?:select|insert|update|delete|where|set|if|choose|when|otherwise|foreach|trim|sql|selectKey|mapper)\b/i;
            const CLOSE_TAG_RE = /^<\/[a-zA-Z]/;
            const lines = out.split('\n');
            const res = [];
            let tagDepth = 0;
            let prevWasTag = false;
            for (let i = 0; i < lines.length; i++) {
                const raw = lines[i];
                const trimmed = raw.trim();
                if (trimmed === '') {
                    const nextTrim = (lines[i + 1] || '').trim();
                    if (prevWasTag || CLOSE_TAG_RE.test(nextTrim) || OPEN_TAG_RE.test(nextTrim)) continue;
                    res.push('');
                    continue;
                }
                if (CLOSE_TAG_RE.test(trimmed)) {
                    tagDepth = Math.max(0, tagDepth - 1);
                    res.push(indentUnit.repeat(tagDepth) + trimmed);
                    prevWasTag = true;
                } else if (OPEN_TAG_RE.test(trimmed)) {
                    res.push(indentUnit.repeat(tagDepth) + trimmed);
                    if (!/\/\s*>$/.test(trimmed) && !/<\/[a-zA-Z]+>\s*$/.test(trimmed)) tagDepth++;
                    prevWasTag = true;
                } else {
                    if (tagDepth > 0) {
                        const lineOut = (tagDepth >= 2 && /^(?:AND|OR)\b/i.test(trimmed))
                            ? indentUnit.repeat(tagDepth) + trimmed
                            : indentUnit.repeat(tagDepth) + raw;
                        res.push(lineOut);
                    } else {
                        res.push(raw);
                    }
                    prevWasTag = false;
                }
            }
            return res.join('\n').replace(/\n{3,}/g, '\n\n').trim();
        }

        function formatTokensFallback(stmts, opts) {
            return stmts.map(s => minifyTokens(s, opts)).filter(r => r.trim() !== '').join('\n\n');
        }

        // ==========================================
        // Oracle 9i PL/SQL 블록 분할 & 하이브리드 포매터
        // (PL/SQL 제어·선언 계층은 전용 포매터, 내부 SQL은 sql-formatter 위임)
        // ==========================================
        const PLSQL_CREATE_TARGETS = new Set(['PROCEDURE', 'FUNCTION', 'PACKAGE', 'TRIGGER']);
        const EMBEDDED_SQL_STARTS = new Set(['SELECT', 'WITH', 'INSERT', 'UPDATE', 'DELETE', 'MERGE']);
        const EXPR_CASE_PREV = new Set(['SELECT', 'WHEN', 'THEN', 'ELSE', 'RETURN', 'AND', 'OR', 'IN', 'LIKE', 'CASE']);

        function nextSigIdx(tokens, from) {
            for (let k = from; k < tokens.length; k++) {
                if (tokens[k].type !== 'lc' && tokens[k].type !== 'bc') return k;
            }
            return -1;
        }

        function isPlsqlUnitStart(tokens, idx) {
            const t0 = tokens[idx];
            if (!t0 || t0.type !== 'word') return false;
            if (t0.up === 'DECLARE' || t0.up === 'BEGIN') return true;
            if (t0.up === 'CREATE') {
                let k = nextSigIdx(tokens, idx + 1);
                if (k < 0 || tokens[k].type !== 'word') return false;
                if (tokens[k].up === 'OR') {
                    k = nextSigIdx(tokens, k + 1);
                    if (k < 0 || tokens[k].type !== 'word' || tokens[k].up !== 'REPLACE') return false;
                    k = nextSigIdx(tokens, k + 1);
                }
                if (k < 0 || tokens[k].type !== 'word') return false;
                return PLSQL_CREATE_TARGETS.has(tokens[k].up);
            }
            return false;
        }

        function isStandaloneSlash(sql, tok) {
            if (!tok || tok.type !== 'op' || tok.text !== '/') return false;
            const lineStart = sql.lastIndexOf('\n', tok.start - 1) + 1;
            const nlAfter = sql.indexOf('\n', tok.end);
            const lineEnd = nlAfter < 0 ? sql.length : nlAfter;
            return sql.slice(lineStart, lineEnd).trim() === '/';
        }

        function hasSubprogramBody(tokens, startIdx) {
            let pDepth = 0;
            for (let k = startIdx; k < tokens.length; k++) {
                const t = tokens[k];
                if (t.type === 'lc' || t.type === 'bc') continue;
                if (t.type === 'punct' && t.text === '(') { pDepth++; continue; }
                if (t.type === 'punct' && t.text === ')') { pDepth = Math.max(0, pDepth - 1); continue; }
                if (pDepth === 0) {
                    if (t.type === 'punct' && t.text === ';') return false;
                    if (t.type === 'word' && (t.up === 'IS' || t.up === 'AS')) return true;
                }
            }
            return false;
        }

        function splitTopLevelUnits(sql, tokens) {
            const units = [];
            const n = tokens.length;
            let i = 0;

            while (i < n) {
                // 선행 주석 보존
                const leadStart = i;
                while (i < n && (tokens[i].type === 'lc' || tokens[i].type === 'bc')) i++;
                if (i >= n) {
                    units.push({ kind: 'sql', text: sql.slice(tokens[leadStart].start), tokens: tokens.slice(leadStart), hasSlash: false });
                    break;
                }
                if (isStandaloneSlash(sql, tokens[i])) {
                    i++;
                    continue;
                }

                if (isPlsqlUnitStart(tokens, i)) {
                    const startIdx = leadStart;
                    const stack = [];
                    let pDepth = 0;
                    let prevSig = null;
                    const firstWord = tokens[i].up;

                    if (firstWord === 'CREATE') {
                        stack.push({ kind: 'unit', phase: 'header' });
                    } else if (firstWord === 'DECLARE') {
                        stack.push({ kind: 'anon', phase: 'decl' });
                    } else {
                        stack.push({ kind: 'begin', phase: 'body' });
                    }

                    let k = i + 1;
                    prevSig = tokens[i];
                    let endIdx = n;
                    let hasSlash = false;

                    while (k < n) {
                        const t = tokens[k];
                        if (t.type === 'lc' || t.type === 'bc') { k++; continue; }
                        if (t.type === 'punct' && t.text === '(') { pDepth++; prevSig = t; k++; continue; }
                        if (t.type === 'punct' && t.text === ')') { pDepth = Math.max(0, pDepth - 1); prevSig = t; k++; continue; }

                        const top = stack[stack.length - 1];
                        if (pDepth === 0 && t.type === 'word') {
                            const up = t.up;
                            if (top && top.phase === 'header' && (up === 'IS' || up === 'AS')) {
                                top.phase = 'decl';
                            } else if ((up === 'PROCEDURE' || up === 'FUNCTION') && top && top.phase === 'decl') {
                                if (hasSubprogramBody(tokens, k + 1)) {
                                    stack.push({ kind: 'sub', phase: 'header' });
                                }
                            } else if (up === 'DECLARE' && top && top.phase !== 'header') {
                                stack.push({ kind: 'anon', phase: 'decl' });
                            } else if (up === 'BEGIN') {
                                if (top && (top.phase === 'decl' || top.phase === 'header')) {
                                    top.phase = 'body';
                                } else {
                                    stack.push({ kind: 'begin', phase: 'body' });
                                }
                            } else if (up === 'IF' && (!prevSig || prevSig.up !== 'END')) {
                                stack.push({ kind: 'if', phase: 'body' });
                            } else if (up === 'LOOP' && (!prevSig || prevSig.up !== 'END')) {
                                stack.push({ kind: 'loop', phase: 'body' });
                            } else if (up === 'CASE' && (!prevSig || prevSig.up !== 'END')) {
                                const isExpr = prevSig && (
                                    (prevSig.type === 'op') ||
                                    (prevSig.type === 'punct' && (prevSig.text === '(' || prevSig.text === ',')) ||
                                    (prevSig.type === 'word' && EXPR_CASE_PREV.has(prevSig.up))
                                );
                                stack.push({ kind: isExpr ? 'ecase' : 'scase', phase: 'body' });
                            } else if (up === 'END') {
                                const nk = nextSigIdx(tokens, k + 1);
                                const nextUp = nk >= 0 && tokens[nk].type === 'word' ? tokens[nk].up : '';
                                if (nextUp === 'IF') {
                                    for (let s = stack.length - 1; s >= 0; s--) { if (stack[s].kind === 'if') { stack.splice(s, 1); break; } }
                                    prevSig = tokens[nk];
                                    k = nk + 1;
                                    continue;
                                } else if (nextUp === 'LOOP') {
                                    for (let s = stack.length - 1; s >= 0; s--) { if (stack[s].kind === 'loop') { stack.splice(s, 1); break; } }
                                    prevSig = tokens[nk];
                                    k = nk + 1;
                                    continue;
                                } else if (nextUp === 'CASE') {
                                    for (let s = stack.length - 1; s >= 0; s--) { if (stack[s].kind === 'scase' || stack[s].kind === 'ecase') { stack.splice(s, 1); break; } }
                                    prevSig = tokens[nk];
                                    k = nk + 1;
                                    continue;
                                } else if (top && top.kind === 'ecase') {
                                    stack.pop();
                                } else {
                                    stack.pop();
                                }
                            }
                        } else if (pDepth === 0 && t.type === 'punct' && t.text === ';' && stack.length === 0) {
                            endIdx = k + 1;
                            const after = nextSigIdx(tokens, endIdx);
                            if (after >= 0 && isStandaloneSlash(sql, tokens[after])) {
                                hasSlash = true;
                                k = after + 1;
                            } else {
                                k = endIdx;
                            }
                            break;
                        }
                        prevSig = t;
                        k++;
                    }

                    const unitToks = tokens.slice(startIdx, endIdx);
                    const rawText = sql.slice(tokens[startIdx].start, tokens[endIdx - 1].end);
                    units.push({ kind: 'plsql', text: rawText, tokens: unitToks, hasSlash });
                    i = k;
                    continue;
                }

                // 일반 SQL / MyBatis 단위
                const startIdx = leadStart;
                let pDepth = 0;
                let tagDepth = 0;
                let k = i;
                while (k < n) {
                    const t = tokens[k];
                    if (t.type === 'lc' || t.type === 'bc') { k++; continue; }
                    if (k > i && pDepth === 0 && tagDepth === 0 && isPlsqlUnitStart(tokens, k)) {
                        break;
                    }
                    if (t.type === 'tag') {
                        if (t.closing) {
                            tagDepth = Math.max(0, tagDepth - 1);
                            if (tagDepth === 0) { k++; break; }
                        } else if (!t.selfClose) {
                            tagDepth++;
                        }
                        k++;
                        continue;
                    }
                    if (t.type === 'punct' && t.text === '(') { pDepth++; k++; continue; }
                    if (t.type === 'punct' && t.text === ')') { pDepth = Math.max(0, pDepth - 1); k++; continue; }
                    if (pDepth === 0 && tagDepth === 0 && t.type === 'punct' && t.text === ';') {
                        k++;
                        break;
                    }
                    if (pDepth === 0 && tagDepth === 0 && isStandaloneSlash(sql, t)) {
                        break;
                    }
                    k++;
                }
                const unitToks = tokens.slice(startIdx, k);
                const rawText = sql.slice(tokens[startIdx].start, tokens[k - 1].end);
                units.push({ kind: 'sql', text: rawText, tokens: unitToks, hasSlash: false });
                i = k;
            }
            return units;
        }

        function formatInlineTokens(toks, opts) {
            let out = '';
            let prev = null;
            for (let p = 0; p < toks.length; p++) {
                const t = toks[p];
                if (t.type === 'lc' || t.type === 'bc') {
                    if (!opts.keepComments && !t.hint) continue;
                    out += (out === '' ? '' : ' ') + t.text;
                    prev = t;
                    continue;
                }
                const next = toks[p + 1];
                const text = (t.type === 'word' || t.type === 'attr') ? caseWord(t, next, opts) : t.text;
                out += (out === '' ? '' : spaceBefore(prev, t)) + text;
                prev = t;
            }
            return out.trim();
        }

        // tabularLeft / tabularRight 모드에서 중첩 괄호(특히 AND/OR 내부 표현식 괄호) 계단형 들여쓰기 보정
        function reindentTabularParens(formatted, indentUnit) {
            if (!formatted) return formatted;
            const rawLines = formatted.split('\n');
            const { tokens } = tokenize(formatted);
            const offsetToLine = createLineOf(formatted);
            const isSig = (t) => t && t.type !== 'lc' && t.type !== 'bc';
            const nextSigTok = (idx) => {
                for (let k = idx + 1; k < tokens.length; k++) {
                    if (isSig(tokens[k])) return tokens[k];
                }
                return null;
            };

            const lineEvents = Array.from({ length: rawLines.length }, () => []);
            for (let i = 0; i < tokens.length; i++) {
                const t = tokens[i];
                if (t.type === 'punct' && (t.text === '(' || t.text === ')')) {
                    const ln = offsetToLine(t.start);
                    if (t.text === '(') {
                        const nxt = nextSigTok(i);
                        const isSub = Boolean(nxt && nxt.type === 'word' && (nxt.up === 'SELECT' || nxt.up === 'WITH'));
                        lineEvents[ln].push({ type: '(', isSub });
                    } else {
                        lineEvents[ln].push({ type: ')' });
                    }
                }
            }

            const stack = [];
            const outLines = [];
            for (let ln = 0; ln < rawLines.length; ln++) {
                const line = rawLines[ln];
                const evs = lineEvents[ln];
                let leadingCloses = 0;
                if (/^\s*\)/.test(line)) {
                    for (let k = 0; k < evs.length && evs[k].type === ')'; k++) leadingCloses++;
                }

                // 현재 줄의 선행 닫는 괄호 반영 전/후 exprDepth 계산
                let popCount = 0;
                let closedExpr = false;
                while (popCount < leadingCloses && stack.length > 0) {
                    const top = stack.pop();
                    if (!top.isSub) closedExpr = true;
                    popCount++;
                }

                let exprDepth = 0;
                let subDepth = 0;
                for (let k = 0; k < stack.length; k++) {
                    if (stack[k].isSub) subDepth++;
                    else exprDepth++;
                }

                let nextLine = line;
                const trimmed = line.trim();
                if (trimmed && (exprDepth > 0 || closedExpr)) {
                    const baseCol = 10 * (subDepth + 1);
                    const extraPad = indentUnit.repeat(exprDepth);
                    // tabularLeft / tabularRight 에서 괄호 안의 AND/OR가 키워드 컬럼(0열/우측정렬)으로 당겨진 경우 본문 기준으로 정렬
                    const andOrMatch = line.match(/^\s*(AND|OR)\s+([\s\S]+)$/i);
                    if (andOrMatch && exprDepth > 0) {
                        nextLine = ' '.repeat(baseCol) + extraPad + andOrMatch[1] + ' ' + andOrMatch[2].trimStart();
                    } else if (exprDepth > 0) {
                        // 이미 subDepth 기반 공백(baseCol)으로 시작하면 그대로 추가 들여쓰기만 삽입
                        if (line.startsWith(' '.repeat(baseCol))) {
                            nextLine = ' '.repeat(baseCol) + extraPad + line.slice(baseCol);
                        } else {
                            nextLine = ' '.repeat(baseCol) + extraPad + trimmed;
                        }
                    } else if (closedExpr) {
                        // 최외곽 표현식 닫는 괄호 `)` 정렬
                        nextLine = ' '.repeat(baseCol) + trimmed;
                    }
                }
                outLines.push(nextLine);

                // 남은 괄호 이벤트 반영
                for (let k = leadingCloses; k < evs.length; k++) {
                    if (evs[k].type === '(') stack.push({ isSub: evs[k].isSub });
                    else if (stack.length > 0) stack.pop();
                }
            }
            return outLines.join('\n');
        }

        function formatSqlDialectRaw(sql, opts) {
            const kwCase = opts.kwCase === 'keep' ? 'preserve' : opts.kwCase;
            const style = opts.indentStyle || 'standard';
            const indentUnit = opts.indent === 'tab' ? '\t' : ' '.repeat(Number(opts.indent) || 4);
            let formatted = __SQLF.formatDialect(sql, {
                dialect: ORACLE9I_DIALECT,
                tabWidth: opts.indent === 'tab' ? 4 : (Number(opts.indent) || 4),
                useTabs: opts.indent === 'tab',
                keywordCase: kwCase,
                dataTypeCase: kwCase,
                functionCase: kwCase,
                indentStyle: style,
                logicalOperatorNewline: opts.andOrPos || 'before',
                linesBetweenQueries: 1,
                paramTypes: {
                    named: [':'],
                    numbered: [':'],
                    custom: [{ regex: '[#$]\\{[^}]*\\}' }, { regex: '&&?[A-Za-z_][A-Za-z0-9_$#]*\\.?' }]
                }
            });
            formatted = normalizeOracleOuterJoin(formatted);
            if (style === 'tabularLeft' || style === 'tabularRight') {
                formatted = reindentTabularParens(formatted, indentUnit);
            }
            return formatted;
        }

        function formatCallableSql(sql, opts, indentUnit) {
            const m = sql.match(/^\s*\{\s*(?:([#$]\{[^}]*\}|\?)\s*=\s*)?(call)\s+([A-Za-z0-9_.$"]+)\s*\(([\s\S]*)\)\s*\}\s*$/i);
            if (!m) return null;
            const retParam = m[1] || '';
            const callKw = opts.kwCase === 'lower' ? 'call' : (opts.kwCase === 'upper' ? 'CALL' : m[2]);
            const procName = m[3];
            const argsRaw = m[4].trim();
            // 쉼표 분리 (괄호 및 #{...} 내부 쉼표 보호)
            const args = [];
            let cur = '';
            let pDepth = 0;
            let bDepth = 0;
            let inStr = false;
            for (let i = 0; i < argsRaw.length; i++) {
                const c = argsRaw[i];
                if (c === "'") { inStr = !inStr; cur += c; continue; }
                if (!inStr) {
                    if (c === '(') pDepth++;
                    else if (c === ')') pDepth = Math.max(0, pDepth - 1);
                    else if (c === '{') bDepth++;
                    else if (c === '}') bDepth = Math.max(0, bDepth - 1);
                    else if (c === ',' && pDepth === 0 && bDepth === 0) {
                        args.push(cur.trim());
                        cur = '';
                        continue;
                    }
                }
                cur += c;
            }
            if (cur.trim()) args.push(cur.trim());
            const head = (retParam ? retParam + ' = ' : '') + callKw + ' ' + procName;
            if (args.length <= 1) {
                return '{ ' + head + '(' + (args[0] || '') + ') }';
            }
            const inner = args.map(a => indentUnit.repeat(2) + a).join(',\n');
            return '{\n' + indentUnit + head + '(\n' + inner + '\n' + indentUnit + ')\n}';
        }

        function formatSqlUnit(sql, opts, indentUnit) {
            const cleaned = opts.keepComments ? sql : stripNonHintComments(sql);
            const { masked, tags } = maskMyBatis(cleaned);
            // MyBatis { CALL ... } 구문 처리
            const bareForCall = masked.replace(/\/\*__MBTAG_\d+__\*\//g, '').trim();
            if (/^\{\s*(?:(?:[#$]\{[^}]*\}|\?)\s*=\s*)?call\b/i.test(bareForCall)) {
                const callFmt = formatCallableSql(bareForCall, opts, indentUnit);
                if (callFmt) {
                    const replaced = masked.replace(/\{[\s\S]*\}/, () => '\n' + callFmt + '\n');
                    return unmaskMyBatis(replaced, tags, indentUnit);
                }
            }
            let formatted = formatSqlDialectRaw(masked, opts);
            return unmaskMyBatis(formatted, tags, indentUnit);
        }

        function formatEmbeddedSql(toks, opts, indentUnit, depth) {
            const rawSql = formatInlineTokens(toks, Object.assign({}, opts, { kwCase: 'keep' }));
            let formatted;
            try {
                formatted = formatSqlDialectRaw(rawSql, opts);
            } catch (e) {
                formatted = formatInlineTokens(toks, opts);
            }
            const pad = indentUnit.repeat(Math.max(0, depth));
            return formatted.split('\n').map(l => (l.trim() ? pad + l : '')).join('\n');
        }

        function formatPlsqlHeader(headerToks, opts, indentUnit, baseDepth) {
            const pad = indentUnit.repeat(baseDepth);
            // 최상위 파라미터 괄호 구간 탐색
            let openIdx = -1;
            let closeIdx = -1;
            let pDepth = 0;
            for (let i = 0; i < headerToks.length; i++) {
                const t = headerToks[i];
                if (t.type === 'punct' && t.text === '(') {
                    if (pDepth === 0 && openIdx < 0) openIdx = i;
                    pDepth++;
                } else if (t.type === 'punct' && t.text === ')') {
                    pDepth = Math.max(0, pDepth - 1);
                    if (pDepth === 0 && openIdx >= 0 && closeIdx < 0) { closeIdx = i; break; }
                }
            }
            if (openIdx < 0 || closeIdx < 0) {
                return [pad + formatInlineTokens(headerToks, opts)];
            }
            // 파라미터 목록 분리
            const params = [];
            let cur = [];
            let d = 0;
            for (let i = openIdx + 1; i < closeIdx; i++) {
                const t = headerToks[i];
                if (t.type === 'punct' && t.text === '(') d++;
                else if (t.type === 'punct' && t.text === ')') d = Math.max(0, d - 1);
                if (d === 0 && t.type === 'punct' && t.text === ',') {
                    if (cur.length) params.push(cur);
                    cur = [];
                    continue;
                }
                cur.push(t);
            }
            if (cur.length) params.push(cur);

            const before = formatInlineTokens(headerToks.slice(0, openIdx), opts);
            const after = formatInlineTokens(headerToks.slice(closeIdx + 1), opts);
            const single = before + ' (' + params.map(p => formatInlineTokens(p, opts)).join(', ') + ')' + (after ? ' ' + after : '');
            if (params.length <= 1 && single.length <= 84) {
                return [pad + single];
            }
            const lines = [pad + before + ' ('];
            const pPad = indentUnit.repeat(baseDepth + 1);
            params.forEach((p, idx) => {
                lines.push(pPad + formatInlineTokens(p, opts) + (idx < params.length - 1 ? ',' : ''));
            });
            lines.push(pad + ')' + (after ? ' ' + after : ''));
            return lines;
        }

        function formatPlsqlCaseExprStmt(buf, opts, indentUnit, baseDepth) {
            let hasCase = false;
            for (let k = 0; k < buf.length; k++) {
                if (buf[k].type === 'word' && buf[k].text.toUpperCase() === 'CASE') {
                    hasCase = true;
                    break;
                }
            }
            if (!hasCase) return null;

            const lines = [];
            let seg = [];
            let segDepth = baseDepth;
            let caseDepth = 0;

            const flushSeg = () => {
                if (!seg.length) return;
                const txt = formatInlineTokens(seg, opts);
                if (txt) lines.push(indentUnit.repeat(Math.max(0, segDepth)) + txt);
                seg = [];
            };

            for (let k = 0; k < buf.length; k++) {
                const tok = buf[k];
                const up = tok.type === 'word' ? tok.text.toUpperCase() : '';

                if (tok.type === 'line_comment') {
                    if (opts.keepComments) {
                        seg.push(tok);
                        flushSeg();
                        segDepth = baseDepth + caseDepth;
                    }
                    continue;
                }

                if (up === 'CASE') {
                    seg.push(tok);
                    caseDepth++;
                    continue;
                }

                if (up === 'WHEN' && caseDepth > 0) {
                    flushSeg();
                    segDepth = baseDepth + caseDepth;
                    seg.push(tok);
                    continue;
                }

                if (up === 'ELSE' && caseDepth > 0) {
                    flushSeg();
                    segDepth = baseDepth + caseDepth;
                    seg.push(tok);
                    continue;
                }

                if (up === 'END' && caseDepth > 0) {
                    flushSeg();
                    caseDepth--;
                    segDepth = baseDepth + caseDepth;
                    seg.push(tok);
                    continue;
                }

                seg.push(tok);
            }
            flushSeg();
            return lines.length > 1 ? lines : null;
        }

        function formatPlsqlUnit(unit, opts, indentUnit) {
            const toks = unit.tokens.filter(t => opts.keepComments || (t.type !== 'lc' && (t.type !== 'bc' || t.hint)));
            const out = [];
            const stack = [];
            let depth = 0;
            let i = 0;
            const n = toks.length;

            const emitLine = (d, text) => {
                if (!text) return;
                out.push(indentUnit.repeat(Math.max(0, d)) + text);
            };
            const collectUntil = (startIdx, stopFn) => {
                const buf = [];
                let pDepth = 0;
                let k = startIdx;
                while (k < n) {
                    const t = toks[k];
                    if (t.type === 'punct' && t.text === '(') pDepth++;
                    else if (t.type === 'punct' && t.text === ')') pDepth = Math.max(0, pDepth - 1);
                    buf.push(t);
                    if (pDepth === 0 && stopFn(t, k)) { k++; break; }
                    k++;
                }
                return { buf, next: k };
            };
            const collectStmt = (startIdx) => collectUntil(startIdx, (t) => t.type === 'punct' && t.text === ';');
            const topFrame = () => stack[stack.length - 1];

            while (i < n) {
                const t = toks[i];
                // 독립 주석 / 라벨
                if (t.type === 'lc' || t.type === 'bc') {
                    emitLine(depth, t.text);
                    i++;
                    continue;
                }
                if (t.type === 'label') {
                    emitLine(Math.max(0, depth), t.text);
                    i++;
                    continue;
                }

                const up = t.type === 'word' ? t.up : '';
                const top = topFrame();

                // 1) CREATE [OR REPLACE] PROCEDURE|FUNCTION|PACKAGE [BODY]|TRIGGER 헤더
                if (up === 'CREATE' && isPlsqlUnitStart(toks, i)) {
                    let isPkg = false;
                    for (let q = i + 1; q < Math.min(n, i + 6); q++) {
                        if (toks[q].type === 'word' && toks[q].up === 'PACKAGE') { isPkg = true; break; }
                    }
                    const { buf, next } = collectUntil(i, (tk) =>
                        (tk.type === 'word' && (tk.up === 'IS' || tk.up === 'AS')) ||
                        (tk.type === 'punct' && tk.text === ';')
                    );
                    formatPlsqlHeader(buf, opts, indentUnit, depth).forEach(l => out.push(l));
                    const lastSig = buf[buf.length - 1];
                    if (lastSig && lastSig.type === 'word' && (lastSig.up === 'IS' || lastSig.up === 'AS')) {
                        stack.push({ type: isPkg ? 'pkg' : 'unit', phase: 'decl', baseDepth: depth });
                        depth = depth + 1;
                    }
                    i = next;
                    continue;
                }

                // 2) 패키지/선언부 내부 중첩 PROCEDURE / FUNCTION
                if ((up === 'PROCEDURE' || up === 'FUNCTION') && top && top.phase === 'decl') {
                    if (out.length > 0 && out[out.length - 1] !== '' && top.type === 'pkg') out.push('');
                    const { buf, next } = collectUntil(i, (tk) =>
                        (tk.type === 'word' && (tk.up === 'IS' || tk.up === 'AS')) ||
                        (tk.type === 'punct' && tk.text === ';')
                    );
                    formatPlsqlHeader(buf, opts, indentUnit, depth).forEach(l => out.push(l));
                    const lastSig = buf[buf.length - 1];
                    if (lastSig && lastSig.type === 'word' && (lastSig.up === 'IS' || lastSig.up === 'AS')) {
                        stack.push({ type: 'sub', phase: 'decl', baseDepth: depth });
                        depth = depth + 1;
                    }
                    i = next;
                    continue;
                }

                // 3) DECLARE
                if (up === 'DECLARE') {
                    emitLine(depth, caseWord(t, null, opts));
                    stack.push({ type: 'anon', phase: 'decl', baseDepth: depth });
                    depth = depth + 1;
                    i++;
                    continue;
                }

                // 4) CURSOR c_name [...] IS SELECT ...;
                if (up === 'CURSOR' && top && top.phase === 'decl') {
                    const { buf, next } = collectStmt(i);
                    let isIdx = -1;
                    let pd = 0;
                    for (let q = 0; q < buf.length; q++) {
                        if (buf[q].type === 'punct' && buf[q].text === '(') pd++;
                        else if (buf[q].type === 'punct' && buf[q].text === ')') pd = Math.max(0, pd - 1);
                        else if (pd === 0 && buf[q].type === 'word' && buf[q].up === 'IS') { isIdx = q; break; }
                    }
                    if (isIdx >= 0 && isIdx + 1 < buf.length) {
                        emitLine(depth, formatInlineTokens(buf.slice(0, isIdx + 1), opts));
                        out.push(formatEmbeddedSql(buf.slice(isIdx + 1), opts, indentUnit, depth + 1));
                    } else {
                        emitLine(depth, formatInlineTokens(buf, opts));
                    }
                    i = next;
                    continue;
                }

                // 5) BEGIN
                if (up === 'BEGIN') {
                    if (top && top.phase === 'decl') {
                        emitLine(top.baseDepth, caseWord(t, null, opts));
                        top.phase = 'body';
                        depth = top.baseDepth + 1;
                    } else {
                        emitLine(depth, caseWord(t, null, opts));
                        stack.push({ type: 'begin', phase: 'body', baseDepth: depth });
                        depth = depth + 1;
                    }
                    i++;
                    continue;
                }

                // 6) EXCEPTION
                if (up === 'EXCEPTION' && top) {
                    const base = top.baseDepth;
                    emitLine(base, caseWord(t, null, opts));
                    top.phase = 'exception';
                    depth = base + 1;
                    i++;
                    continue;
                }

                // 7) WHEN ... THEN (EXCEPTION 또는 PL/SQL CASE 내부)
                if (up === 'WHEN' && top && (top.phase === 'exception' || top.type === 'case')) {
                    const { buf, next } = collectUntil(i, (tk) => tk.type === 'word' && tk.up === 'THEN');
                    emitLine(top.baseDepth + 1, formatInlineTokens(buf, opts));
                    depth = top.baseDepth + 2;
                    i = next;
                    continue;
                }

                // 8) IF ... THEN / ELSIF ... THEN / ELSE
                if (up === 'IF') {
                    const { buf, next } = collectUntil(i, (tk) => tk.type === 'word' && tk.up === 'THEN');
                    emitLine(depth, formatInlineTokens(buf, opts));
                    stack.push({ type: 'if', phase: 'body', baseDepth: depth });
                    depth = depth + 1;
                    i = next;
                    continue;
                }
                if (up === 'ELSIF' && top && top.type === 'if') {
                    const { buf, next } = collectUntil(i, (tk) => tk.type === 'word' && tk.up === 'THEN');
                    emitLine(top.baseDepth, formatInlineTokens(buf, opts));
                    depth = top.baseDepth + 1;
                    i = next;
                    continue;
                }
                if (up === 'ELSE' && top && (top.type === 'if' || top.type === 'case')) {
                    if (top.type === 'if') {
                        emitLine(top.baseDepth, caseWord(t, null, opts));
                        depth = top.baseDepth + 1;
                    } else {
                        emitLine(top.baseDepth + 1, caseWord(t, null, opts));
                        depth = top.baseDepth + 2;
                    }
                    i++;
                    continue;
                }

                // 9) FOR / WHILE / LOOP
                if (up === 'FOR' || up === 'WHILE' || up === 'LOOP') {
                    const { buf, next } = collectUntil(i, (tk) => tk.type === 'word' && tk.up === 'LOOP');
                    // FOR rec IN (SELECT ...) LOOP 패턴 검사
                    let subStart = -1;
                    let subEnd = -1;
                    let pd = 0;
                    for (let q = 0; q < buf.length; q++) {
                        if (buf[q].type === 'punct' && buf[q].text === '(') {
                            if (pd === 0 && buf[q + 1] && buf[q + 1].type === 'word' && buf[q + 1].up === 'SELECT') subStart = q;
                            pd++;
                        } else if (buf[q].type === 'punct' && buf[q].text === ')') {
                            pd = Math.max(0, pd - 1);
                            if (pd === 0 && subStart >= 0 && subEnd < 0) subEnd = q;
                        }
                    }
                    if (subStart >= 0 && subEnd > subStart) {
                        emitLine(depth, formatInlineTokens(buf.slice(0, subStart + 1), opts));
                        out.push(formatEmbeddedSql(buf.slice(subStart + 1, subEnd), opts, indentUnit, depth + 1));
                        emitLine(depth, formatInlineTokens(buf.slice(subEnd), opts));
                    } else {
                        emitLine(depth, formatInlineTokens(buf, opts));
                    }
                    stack.push({ type: 'loop', phase: 'body', baseDepth: depth });
                    depth = depth + 1;
                    i = next;
                    continue;
                }

                // 10) PL/SQL 문장형 CASE
                if (up === 'CASE') {
                    const { buf, next } = collectUntil(i, (tk, idx) => {
                        const nk = nextSigIdx(toks, idx + 1);
                        return nk >= 0 && toks[nk].type === 'word' && toks[nk].up === 'WHEN';
                    });
                    emitLine(depth, formatInlineTokens(buf, opts));
                    stack.push({ type: 'case', phase: 'body', baseDepth: depth });
                    depth = depth + 1;
                    i = next;
                    continue;
                }

                // 11) END [IF | LOOP | CASE | name];
                if (up === 'END') {
                    const { buf, next } = collectStmt(i);
                    const second = buf[1] && buf[1].type === 'word' ? buf[1].up : '';
                    let targetDepth = Math.max(0, depth - 1);
                    if (second === 'IF') {
                        for (let s = stack.length - 1; s >= 0; s--) { if (stack[s].type === 'if') { targetDepth = stack[s].baseDepth; stack.splice(s, 1); break; } }
                    } else if (second === 'LOOP') {
                        for (let s = stack.length - 1; s >= 0; s--) { if (stack[s].type === 'loop') { targetDepth = stack[s].baseDepth; stack.splice(s, 1); break; } }
                    } else if (second === 'CASE') {
                        for (let s = stack.length - 1; s >= 0; s--) { if (stack[s].type === 'case') { targetDepth = stack[s].baseDepth; stack.splice(s, 1); break; } }
                    } else if (stack.length) {
                        const popped = stack.pop();
                        targetDepth = popped.baseDepth;
                    }
                    emitLine(targetDepth, formatInlineTokens(buf, opts));
                    const curTop = topFrame();
                    if (curTop) {
                        depth = curTop.phase === 'exception' ? curTop.baseDepth + 2 : curTop.baseDepth + 1;
                    } else {
                        depth = 0;
                    }
                    i = next;
                    continue;
                }

                // 12) 내장 SQL 문장 (SELECT / WITH / INSERT / UPDATE / DELETE / MERGE) -> sql-formatter 위임
                if (EMBEDDED_SQL_STARTS.has(up)) {
                    const { buf, next } = collectStmt(i);
                    out.push(formatEmbeddedSql(buf, opts, indentUnit, depth));
                    i = next;
                    continue;
                }

                // 13) 일반 PL/SQL 문장 (변수 선언, PRAGMA, := 대입, RETURN, COMMIT, ROLLBACK, 프로시저 호출 등)
                const { buf, next } = collectStmt(i);
                const caseLines = formatPlsqlCaseExprStmt(buf, opts, indentUnit, depth);
                if (caseLines) {
                    caseLines.forEach(l => out.push(l));
                } else {
                    emitLine(depth, formatInlineTokens(buf, opts));
                }
                i = next;
            }

            if (unit.hasSlash) out.push('/');
            return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
        }

        function runTransform(sql, opts) {
            const { tokens, warnings } = tokenize(sql);
            if (!sql.trim()) {
                return { text: '', warnings, statements: 0, tokens: 0, engine: 'sql-formatter', fallbackReason: '' };
            }
            const units = splitTopLevelUnits(sql, tokens);
            if (opts.mode === 'minify') {
                const stmts = splitStatements(tokens).filter(s => s.some(t => t.type !== 'punct' || t.text !== ';'));
                const results = stmts.map(s => minifyTokens(s, opts)).filter(r => r.trim() !== '');
                return {
                    text: results.join('\n'),
                    warnings,
                    statements: units.length || stmts.length,
                    tokens: tokens.length,
                    engine: 'minify',
                    fallbackReason: ''
                };
            }

            const indentUnit = opts.indent === 'tab' ? '\t' : ' '.repeat(Number(opts.indent) || 4);
            let usedPlsql = false;
            let usedSql = false;
            let usedFallback = false;
            let fallbackReason = '';
            const formattedParts = [];

            for (let i = 0; i < units.length; i++) {
                const u = units[i];
                if (u.kind === 'plsql') {
                    usedPlsql = true;
                    formattedParts.push(formatPlsqlUnit(u, opts, indentUnit));
                } else {
                    usedSql = true;
                    try {
                        formattedParts.push(formatSqlUnit(u.text, opts, indentUnit));
                    } catch (err) {
                        usedFallback = true;
                        if (!fallbackReason) fallbackReason = err && err.message ? err.message : '구문 파싱 오류';
                        const subStmts = splitStatements(u.tokens).filter(s => s.some(t => t.type !== 'punct' || t.text !== ';'));
                        formattedParts.push(formatTokensFallback(subStmts, opts));
                    }
                }
            }

            let engine = 'sql-formatter';
            if (usedFallback) engine = 'fallback';
            else if (usedPlsql && usedSql) engine = 'hybrid';
            else if (usedPlsql) engine = 'plsql';

            return {
                text: formattedParts.filter(p => p.trim() !== '').join('\n\n'),
                warnings,
                statements: units.length,
                tokens: tokens.length,
                engine,
                fallbackReason
            };
        }

        // ==========================================
        // 분석 (테이블/Alias / 조인 / 바인드 변수 / 아웃라인 / 괄호 균형)
        // ==========================================
        function normalizeParamToken(text, posIdx) {
            if (text === '?') {
                return { key: '?#' + posIdx, label: '? #' + posIdx, rawType: '?' };
            }
            if ((text[0] === '#' || text[0] === '$') && text[1] === '{') {
                const inner = text.slice(2, -1).trim();
                const name = inner.split(',')[0].trim() || inner;
                return { key: text[0] + ':' + name, label: text[0] + '{' + name + '}', rawType: text[0] };
            }
            return { key: text, label: text, rawType: text[0] };
        }

        // ==========================================
        // 바인드 변수 치환 & MyBatis 로그 파서
        // ==========================================
        const bindValues = new Map();

        function parseMyBatisLogParams(logText) {
            let body = String(logText || '').trim();
            body = body.replace(/^.*?\bParameters\s*:\s*/i, '');
            if (!body) return [];
            const parts = [];
            let cur = '';
            let pDepth = 0;
            for (let i = 0; i < body.length; i++) {
                const c = body[i];
                if (c === '(') pDepth++;
                else if (c === ')') pDepth = Math.max(0, pDepth - 1);
                if (c === ',' && pDepth === 0) {
                    parts.push(cur.trim());
                    cur = '';
                    continue;
                }
                cur += c;
            }
            if (cur.trim()) parts.push(cur.trim());

            const NUM_TYPES = new Set(['INTEGER', 'LONG', 'BIGDECIMAL', 'DOUBLE', 'FLOAT', 'SHORT', 'BYTE', 'NUMBER']);
            return parts.map((item) => {
                if (/^null$/i.test(item)) return 'NULL';
                const m = item.match(/^([\s\S]*?)\(([A-Za-z0-9_]+)\)$/);
                if (!m) return item;
                const val = m[1];
                const typ = m[2].toUpperCase();
                if (NUM_TYPES.has(typ)) return val.trim();
                return "'" + val.replace(/'/g, "''") + "'";
            });
        }

        function formatBindLiteral(val, rawType) {
            const v = String(val == null ? '' : val).trim();
            if (!v) return null;
            if (rawType === '$') return v;
            if (/^NULL$/i.test(v)) return 'NULL';
            if (/^(?:SYSDATE|SYSTIMESTAMP|CURRENT_DATE|CURRENT_TIMESTAMP)$/i.test(v)) return v.toUpperCase();
            if (/^'[\s\S]*'$/.test(v)) return v;
            if (/^(?:TO_DATE|TO_TIMESTAMP|TO_NUMBER|TO_CHAR|NVL|DECODE)\s*\(/i.test(v)) return v;
            if (/^[+-]?\d+(?:\.\d+)?$/.test(v)) return v;
            return "'" + v.replace(/'/g, "''") + "'";
        }

        function buildBoundSql(sql, valuesMap) {
            if (!sql) return { text: '', replacedCount: 0 };
            const { tokens } = tokenize(sql);
            let out = '';
            let last = 0;
            let posIdx = 0;
            let replacedCount = 0;
            for (let i = 0; i < tokens.length; i++) {
                const t = tokens[i];
                if (t.type !== 'param') continue;
                if (t.text === '?') posIdx++;
                const meta = normalizeParamToken(t.text, posIdx);
                const rawVal = valuesMap.get(meta.key);
                if (rawVal != null && String(rawVal).trim() !== '') {
                    const lit = formatBindLiteral(rawVal, meta.rawType);
                    if (lit !== null) {
                        out += sql.slice(last, t.start) + lit;
                        last = t.end;
                        replacedCount++;
                    }
                }
            }
            out += sql.slice(last);
            return { text: out, replacedCount };
        }

        // ==========================================
        // 구문 / 블록 단위 Fold 범위 계산 (결과 뷰어 전용)
        // ==========================================
        function computeFoldRanges(sql, preTokenized) {
            const ranges = new Map();
            if (!sql || sql.length > HL_MAX_CHARS) return ranges;
            const rawLines = sql.split('\n');
            if (rawLines.length < 2 || rawLines.length > 5000) return ranges;

            const lineOf = createLineOf(sql);
            const addRange = (start, end, topLevel) => {
                if (end <= start) return;
                const prev = ranges.get(start);
                if (!prev || (topLevel && !prev.topLevel) || (topLevel === prev.topLevel && end > prev.end)) {
                    ranges.set(start, { start, end, topLevel: !!topLevel });
                }
            };

            const { tokens } = preTokenized || tokenize(sql);
            if (!tokens.length) return ranges;

            // 1) 최상위 구문 단위 (SELECT/INSERT/UPDATE/DELETE/PLSQL/MyBatis)
            const units = splitTopLevelUnits(sql, tokens);
            units.forEach((u) => {
                if (!u.tokens.length) return;
                const first = u.tokens.find(t => t.type !== 'lc' && t.type !== 'bc') || u.tokens[0];
                const last = u.tokens[u.tokens.length - 1];
                const s = lineOf(first.start);
                let e = lineOf(last.end - 1);
                if (u.hasSlash && e + 1 < rawLines.length && rawLines[e + 1].trim() === '/') e++;
                addRange(s, e, true);
            });

            // 2) DML 4종(SELECT, INSERT, UPDATE, DELETE) 구문 범위 스캔 (PL/SQL 내부 포함)
            //    INSERT ... VALUES (...) 는 컬럼/VALUES 하위 괄호 폴드를 억제하여 INSERT 하나로만 접힘
            const insertParenSuppress = new Set();
            const dmlEndLine = (startTokIdx, isInsert) => {
                let pd = 0;
                let td = 0;
                let lastLine = lineOf(tokens[startTokIdx].end - 1);
                let endIdx = startTokIdx;
                for (let k = startTokIdx; k < tokens.length; k++) {
                    const tk = tokens[k];
                    if (tk.type === 'lc' || tk.type === 'bc') continue;
                    if (tk.type === 'punct' && tk.text === '(') {
                        pd++;
                        if (isInsert && pd === 1) insertParenSuppress.add(k);
                    } else if (tk.type === 'punct' && tk.text === ')') {
                        if (pd === 0) break;
                        pd--;
                    } else if (tk.type === 'tag') {
                        if (tk.closing) {
                            if (td === 0) break;
                            td--;
                        } else if (!tk.selfClose) {
                            td++;
                        }
                    } else if (pd === 0 && td === 0) {
                        if (tk.type === 'punct' && tk.text === ';') {
                            endIdx = k;
                            lastLine = lineOf(tk.end - 1);
                            break;
                        }
                        if (k > startTokIdx && tk.type === 'word' && (tk.up === 'END' || tk.up === 'ELSE' || tk.up === 'ELSIF' || tk.up === 'WHEN' || tk.up === 'EXCEPTION')) {
                            break;
                        }
                    }
                    endIdx = k;
                    lastLine = lineOf(tk.end - 1);
                }
                return { endIdx, endLine: lastLine };
            };

            const insertSuppressedLines = new Set();
            {
                let prevSig = null;
                let pDepth = 0;
                for (let i = 0; i < tokens.length; i++) {
                    const t = tokens[i];
                    if (t.type === 'lc' || t.type === 'bc') continue;
                    if (t.type === 'punct') {
                        if (t.text === '(') pDepth++;
                        else if (t.text === ')') pDepth = Math.max(0, pDepth - 1);
                        prevSig = t;
                        continue;
                    }
                    if (t.type === 'word') {
                        const up = t.up;
                        const isStmtStart = !prevSig ||
                            (prevSig.type === 'punct' && (prevSig.text === ';' || prevSig.text === '}')) ||
                            prevSig.type === 'tag' ||
                            (prevSig.type === 'word' && (
                                prevSig.up === 'BEGIN' || prevSig.up === 'THEN' || prevSig.up === 'ELSE' ||
                                prevSig.up === 'LOOP' || prevSig.up === 'IS' || prevSig.up === 'AS' ||
                                prevSig.up === 'FOR' || prevSig.up === 'RETURN'
                            ));

                        if (up === 'INSERT' && pDepth === 0) {
                            const sLine = lineOf(t.start);
                            const { endIdx, endLine } = dmlEndLine(i, true);
                            addRange(sLine, endLine, pDepth === 0);
                            for (let k = i + 1; k <= endIdx; k++) {
                                const tk = tokens[k];
                                if (tk.type === 'word' && tk.up === 'VALUES') {
                                    insertSuppressedLines.add(lineOf(tk.start));
                                }
                            }
                            // INSERT ... VALUES 내부의 컬럼 목록/VALUES 괄호 시작 라인 억제
                            insertParenSuppress.forEach((tokIdx) => {
                                if (tokIdx > i && tokIdx <= endIdx) {
                                    const ln = lineOf(tokens[tokIdx].start);
                                    if (ln !== sLine) insertSuppressedLines.add(ln);
                                }
                            });
                        } else if ((up === 'UPDATE' || up === 'DELETE') && pDepth === 0) {
                            const skip = prevSig && prevSig.type === 'word' && (prevSig.up === 'ON' || prevSig.up === 'FOR');
                            if (!skip && isStmtStart) {
                                const { endLine } = dmlEndLine(i, false);
                                addRange(lineOf(t.start), endLine, false);
                            }
                        } else if (up === 'SELECT') {
                            const afterInsert = prevSig && prevSig.type === 'word' && (prevSig.up === 'INTO' || prevSig.up === 'VALUES');
                            const inSubqueryParen = prevSig && prevSig.type === 'punct' && prevSig.text === '(';
                            if (!afterInsert && !inSubqueryParen && (pDepth === 0 || isStmtStart)) {
                                const { endLine } = dmlEndLine(i, false);
                                addRange(lineOf(t.start), endLine, false);
                            }
                        }
                    }
                    prevSig = t;
                }
            }

            // 3) 내부 중첩 블록 (주석, 괄호/중괄호, MyBatis 태그, PL/SQL 제어·섹션 블록)
            const parenStack = [];
            const braceStack = [];
            const tagStack = [];
            const blockStack = [];
            let pendingLoopStart = -1;
            let cursorStart = -1;
            let prevSig = null;

            for (let i = 0; i < tokens.length; i++) {
                const t = tokens[i];
                if (t.type === 'bc') {
                    addRange(lineOf(t.start), lineOf(t.end - 1), false);
                    continue;
                }
                if (t.type === 'lc') continue;

                const ln = lineOf(t.start);
                if (t.type === 'punct') {
                    if (t.text === '(') {
                        parenStack.push({ line: ln, suppressed: insertParenSuppress.has(i) });
                    } else if (t.text === ')') {
                        if (parenStack.length) {
                            const p = parenStack.pop();
                            if (!p.suppressed && !insertSuppressedLines.has(p.line)) {
                                addRange(p.line, ln, false);
                            }
                        }
                    } else if (t.text === '{') {
                        braceStack.push(ln);
                    } else if (t.text === '}') {
                        if (braceStack.length) addRange(braceStack.pop(), ln, false);
                    } else if (t.text === ';') {
                        if (cursorStart >= 0 && parenStack.length === 0) {
                            addRange(cursorStart, ln, false);
                            cursorStart = -1;
                        }
                        pendingLoopStart = -1;
                    }
                    prevSig = t;
                    continue;
                }

                if (t.type === 'tag') {
                    if (t.closing) {
                        if (tagStack.length) addRange(tagStack.pop(), ln, false);
                    } else if (!t.selfClose) {
                        tagStack.push(ln);
                    }
                    prevSig = t;
                    continue;
                }

                if (t.type === 'word') {
                    const up = t.up;
                    const top = blockStack[blockStack.length - 1];

                    if (up === 'CURSOR' && parenStack.length === 0) {
                        cursorStart = ln;
                    } else if ((up === 'PROCEDURE' || up === 'FUNCTION') && (!prevSig || (prevSig.up !== 'REPLACE' && prevSig.up !== 'CREATE'))) {
                        if (hasSubprogramBody(tokens, i + 1)) {
                            blockStack.push({ type: 'sub', start: ln, beginLine: -1, excLine: -1 });
                        }
                    } else if (up === 'DECLARE') {
                        blockStack.push({ type: 'anon', start: ln, beginLine: -1, excLine: -1 });
                    } else if (up === 'BEGIN') {
                        if (top && (top.type === 'sub' || top.type === 'anon') && top.beginLine < 0) {
                            top.beginLine = ln;
                        } else {
                            blockStack.push({ type: 'begin', start: ln, beginLine: ln, excLine: -1 });
                        }
                    } else if (up === 'EXCEPTION') {
                        for (let s = blockStack.length - 1; s >= 0; s--) {
                            const f = blockStack[s];
                            if (f.type === 'begin' || f.type === 'sub' || f.type === 'anon') {
                                if (f.beginLine >= 0 && ln - 1 > f.beginLine) addRange(f.beginLine, ln - 1, false);
                                f.excLine = ln;
                                break;
                            }
                        }
                    } else if (up === 'IF' && (!prevSig || prevSig.up !== 'END')) {
                        blockStack.push({ type: 'if', start: ln });
                    } else if ((up === 'FOR' || up === 'WHILE') && parenStack.length === 0) {
                        if (pendingLoopStart < 0) pendingLoopStart = ln;
                    } else if (up === 'LOOP' && (!prevSig || prevSig.up !== 'END')) {
                        const sLine = pendingLoopStart >= 0 ? pendingLoopStart : ln;
                        pendingLoopStart = -1;
                        blockStack.push({ type: 'loop', start: sLine });
                    } else if (up === 'CASE' && (!prevSig || prevSig.up !== 'END')) {
                        const isExpr = prevSig && (
                            prevSig.type === 'op' ||
                            (prevSig.type === 'punct' && (prevSig.text === '(' || prevSig.text === ',')) ||
                            (prevSig.type === 'word' && EXPR_CASE_PREV.has(prevSig.up))
                        );
                        blockStack.push({ type: isExpr ? 'ecase' : 'scase', start: ln });
                    } else if (up === 'END') {
                        const nk = nextSigIdx(tokens, i + 1);
                        const nextUp = nk >= 0 && tokens[nk].type === 'word' ? tokens[nk].up : '';
                        if (nextUp === 'IF') {
                            for (let s = blockStack.length - 1; s >= 0; s--) {
                                if (blockStack[s].type === 'if') { addRange(blockStack[s].start, ln, false); blockStack.splice(s, 1); break; }
                            }
                            prevSig = tokens[nk];
                            i = nk;
                            continue;
                        } else if (nextUp === 'LOOP') {
                            for (let s = blockStack.length - 1; s >= 0; s--) {
                                if (blockStack[s].type === 'loop') { addRange(blockStack[s].start, ln, false); blockStack.splice(s, 1); break; }
                            }
                            prevSig = tokens[nk];
                            i = nk;
                            continue;
                        } else if (nextUp === 'CASE') {
                            for (let s = blockStack.length - 1; s >= 0; s--) {
                                if (blockStack[s].type === 'scase' || blockStack[s].type === 'ecase') {
                                    addRange(blockStack[s].start, ln, false);
                                    blockStack.splice(s, 1);
                                    break;
                                }
                            }
                            prevSig = tokens[nk];
                            i = nk;
                            continue;
                        } else if (top && top.type === 'ecase') {
                            addRange(top.start, ln, false);
                            blockStack.pop();
                        } else if (blockStack.length) {
                            const f = blockStack.pop();
                            if (f.excLine >= 0 && ln - 1 > f.excLine) {
                                addRange(f.excLine, ln - 1, false);
                            } else if (f.beginLine >= 0 && ln - 1 > f.beginLine) {
                                addRange(f.beginLine, ln - 1, false);
                            }
                            if (f.type === 'sub' || f.type === 'anon') {
                                addRange(f.start, ln, false);
                            }
                        }
                    }
                }
                prevSig = t;
            }
            return ranges;
        }

        // ==========================================
        // UI
        // ==========================================
        const inEditor = $('in-editor');
        const outViewerEl = $('out-viewer');
        const inArea = $('in-area');
        const inHl = $('in-hl');
        const inspector = $('inspector');
        const inspectorContent = $('inspector-content');
        let runTimer = null;
        let saveTimer = null;

        function createEditorController(editorEl, textarea, gutter, hlEl, cursorEl) {
            let renderedCount = 0;
            let activeIdx = -1;
            let lastHlText = null;
            let hlTooLarge = false;

            function updateActive() {
                const val = textarea.value || '';
                const start = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : 0;
                const before = val.slice(0, start).split(/\r?\n/);
                const line = before.length;
                const col = before[before.length - 1].length + 1;
                cursorEl.textContent = 'Ln ' + line + ', Col ' + col;
                if (activeIdx >= 0 && gutter.children[activeIdx]) gutter.children[activeIdx].classList.remove('active');
                const next = line - 1;
                if (gutter.children[next]) { gutter.children[next].classList.add('active'); activeIdx = next; } else activeIdx = -1;
            }

            function syncScroll() {
                gutter.scrollTop = textarea.scrollTop;
                hlEl.scrollTop = textarea.scrollTop;
                hlEl.scrollLeft = textarea.scrollLeft;
            }

            function renderHighlight(force) {
                const val = textarea.value || '';
                hlTooLarge = val.length > HL_MAX_CHARS;
                const active = state.highlight && !hlTooLarge;
                editorEl.classList.toggle('hl-on', active);
                if (!active) {
                    if (lastHlText !== null) { hlEl.innerHTML = ''; lastHlText = null; }
                    return false;
                }
                if (force || val !== lastHlText) {
                    hlEl.innerHTML = highlightSql(val);
                    lastHlText = val;
                }
                syncScroll();
                return true;
            }

            function render(forceHl) {
                const val = textarea.value || '';
                const count = Math.max(1, val.split(/\r?\n/).length);
                if (count !== renderedCount) {
                    const parts = [];
                    for (let i = 1; i <= count; i++) parts.push('<span class="line-num">' + i + '</span>');
                    gutter.innerHTML = parts.join('');
                    renderedCount = count;
                    activeIdx = -1;
                }
                updateActive();
                renderHighlight(forceHl);
                syncScroll();
            }

            textarea.addEventListener('scroll', syncScroll);
            ['click', 'keyup', 'select', 'focus'].forEach(ev => textarea.addEventListener(ev, updateActive));
            gutter.addEventListener('wheel', (e) => {
                textarea.scrollTop += e.deltaY;
                syncScroll();
                e.preventDefault();
            }, { passive: false });
            return { render, renderHighlight, isTooLarge: () => hlTooLarge };
        }

        function createOutputViewer(viewerEl, cursorEl) {
            let rawText = '';
            let rawLines = [];
            let hlLines = [];
            let ranges = new Map();
            let folded = new Set();
            let dictOffsets = null;
            let activeLine = -1;
            let activeCol = 1;
            let tooLarge = false;
            let hoveredParenId = null;
            let caretParenId = null;

            function updateCursorLabel() {
                const lnText = 'Ln ' + (activeLine >= 0 ? activeLine + 1 : 1) + ', Col ' + activeCol;
                cursorEl.textContent = folded.size > 0 ? lnText + ' · 접힘 ' + folded.size + '개' : lnText;
            }

            function rebuildHighlight() {
                tooLarge = rawText.length > HL_MAX_CHARS;
                if (!tooLarge && rawText) {
                    hlLines = highlightSqlLines(rawText, { colorize: state.highlight, tagParens: true, dictOffsets });
                } else {
                    hlLines = [];
                }
            }

            function syncParenHighlight() {
                viewerEl.querySelectorAll('.tok-paren.paren-match').forEach((el) => el.classList.remove('paren-match'));
                const targetId = hoveredParenId || caretParenId;
                if (!targetId) return;
                viewerEl.querySelectorAll('.tok-paren[data-paren-id="' + targetId + '"]').forEach((el) => el.classList.add('paren-match'));
            }

            function renderRows(preserveScroll) {
                const prevTop = preserveScroll ? viewerEl.scrollTop : 0;
                const prevLeft = preserveScroll ? viewerEl.scrollLeft : 0;
                hoveredParenId = null;
                caretParenId = null;
                if (!rawText) {
                    viewerEl.innerHTML = '<div class="out-placeholder">변환 결과가 여기에 표시됩니다.</div>';
                    updateCursorLabel();
                    return;
                }
                const useRich = !tooLarge && hlLines.length === rawLines.length;
                const parts = [];
                let i = 0;
                while (i < rawLines.length) {
                    const rng = ranges.get(i);
                    const isFolded = Boolean(rng && folded.has(i));
                    const rowCls = 'out-row' + (i === activeLine ? ' active' : '');
                    let foldHtml = '<span class="fold-slot"></span>';
                    if (rng) {
                        const arrow = isFolded ? '&#9656;' : '&#9662;';
                        const label = (i + 1) + '행 ' + (isFolded ? '구문 펼치기' : '구문 접기');
                        foldHtml = '<span class="fold-slot"><button type="button" class="fold-btn' + (isFolded ? ' is-folded' : '') +
                            '" data-fold="' + i + '" title="' + label + '" aria-label="' + label + '">' + arrow + '</button></span>';
                    }
                    const codeHtml = useRich ? (hlLines[i] || '') : escapeHtml(rawLines[i]);
                    const foldedToolsHtml = isFolded
                        ? '<button type="button" class="fold-pill" contenteditable="false" data-fold="' + i + '" title="클릭하여 ' + (rng.end - rng.start) + '줄 펼치기">... ' + (rng.end - rng.start) + '줄</button>' +
                          '<button type="button" class="fold-copy-btn" contenteditable="false" data-fold-copy="' + i + '" title="접힌 구문 전체(' + (rng.end - rng.start + 1) + '줄) 복사" aria-label="접힌 구문 복사">' + SPCommon.iconSvg('ic-copy', 'icon-sm') + '복사</button>'
                        : '';
                    parts.push(
                        '<div class="' + rowCls + '" data-line="' + i + '">' +
                        '<div class="out-gutter"><span class="out-ln">' + (i + 1) + '</span>' + foldHtml + '</div>' +
                        '<div class="out-code" contenteditable="true" spellcheck="false">' + codeHtml + foldedToolsHtml + '</div></div>'
                    );
                    if (isFolded) {
                        i = rng.end + 1;
                    } else {
                        i++;
                    }
                }
                viewerEl.innerHTML = parts.join('');
                if (preserveScroll) {
                    viewerEl.scrollTop = prevTop;
                    viewerEl.scrollLeft = prevLeft;
                }
                updateCursorLabel();
            }

            function setText(text, preTokenized, foldSourceText, nextDictOffsets) {
                rawText = String(text || '');
                rawLines = rawText ? rawText.split('\n') : [];
                dictOffsets = nextDictOffsets instanceof Set && nextDictOffsets.size ? nextDictOffsets : null;
                ranges = computeFoldRanges(foldSourceText != null ? String(foldSourceText) : rawText, preTokenized);
                folded = new Set();
                activeLine = rawLines.length ? 0 : -1;
                activeCol = 1;
                rebuildHighlight();
                renderRows(false);
            }

            function renderHighlight() {
                rebuildHighlight();
                renderRows(true);
            }

            function toggleFold(lineIdx) {
                if (!ranges.has(lineIdx)) return false;
                if (folded.has(lineIdx)) folded.delete(lineIdx);
                else folded.add(lineIdx);
                activeLine = lineIdx;
                renderRows(true);
                return true;
            }

            function copyFoldedBlock(lineIdx) {
                const rng = ranges.get(lineIdx);
                if (!rng) return false;
                const blockText = rawLines.slice(rng.start, rng.end + 1).join('\n');
                copyText(blockText, '접힌 구문 (' + (rng.end - rng.start + 1) + '줄)을 복사했습니다.');
                return true;
            }

            function jumpToLine(lineIdx) {
                if (lineIdx < 0 || lineIdx >= rawLines.length) return false;
                let unfoldedAny = false;
                ranges.forEach((rng, start) => {
                    if (folded.has(start) && rng.start < lineIdx && lineIdx <= rng.end) {
                        folded.delete(start);
                        unfoldedAny = true;
                    }
                });
                activeLine = lineIdx;
                activeCol = 1;
                if (unfoldedAny) {
                    renderRows(true);
                } else {
                    const prev = viewerEl.querySelector('.out-row.active');
                    if (prev) prev.classList.remove('active');
                    updateCursorLabel();
                }
                const target = viewerEl.querySelector('.out-row[data-line="' + lineIdx + '"]');
                if (target) {
                    target.classList.add('active');
                    target.classList.remove('jump-flash');
                    if (target.scrollIntoView) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
                    requestAnimationFrame(() => target.classList.add('jump-flash'));
                }
                return true;
            }

            // 읽기 전용 보호 (커서·선택·복사·방향키는 허용, 편집 입력만 차단)
            viewerEl.addEventListener('beforeinput', (e) => e.preventDefault());
            viewerEl.addEventListener('paste', (e) => e.preventDefault());
            viewerEl.addEventListener('cut', (e) => e.preventDefault());
            viewerEl.addEventListener('drop', (e) => e.preventDefault());
            viewerEl.addEventListener('keydown', (e) => {
                if (e.ctrlKey || e.metaKey || e.altKey) {
                    const k = (e.key || '').toLowerCase();
                    if (k === 'v' || k === 'x' || k === 'z' || k === 'y') e.preventDefault();
                    return;
                }
                const navKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Tab', 'Escape', 'Shift', 'Control', 'Meta', 'Alt', 'CapsLock'];
                if (navKeys.indexOf(e.key) >= 0 || /^F\d+$/.test(e.key)) return;
                e.preventDefault();
            });

            // 괄호 마우스 호버 동시 하이라이트
            viewerEl.addEventListener('mouseover', (e) => {
                const parenEl = e.target && e.target.closest ? e.target.closest('.tok-paren[data-paren-id]') : null;
                const nextId = parenEl ? parenEl.getAttribute('data-paren-id') : null;
                if (nextId !== hoveredParenId) {
                    hoveredParenId = nextId;
                    syncParenHighlight();
                }
            });
            viewerEl.addEventListener('mouseleave', () => {
                if (hoveredParenId) {
                    hoveredParenId = null;
                    syncParenHighlight();
                }
            });

            // 커서 위치(Ln/Col) 및 커서 인접 괄호 동시 하이라이트
            function findParenNearCaret(node, offset) {
                if (!node) return null;
                const el = node.nodeType === 3 ? node.parentElement : node;
                if (el && el.classList && el.classList.contains('tok-paren')) {
                    return el.getAttribute('data-paren-id');
                }
                if (node.nodeType === 3) {
                    if (offset === 0 && node.previousSibling && node.previousSibling.getAttribute) {
                        const id = node.previousSibling.getAttribute('data-paren-id');
                        if (id) return id;
                    }
                    if (offset === (node.nodeValue || '').length && node.nextSibling && node.nextSibling.getAttribute) {
                        const id = node.nextSibling.getAttribute('data-paren-id');
                        if (id) return id;
                    }
                } else if (node.childNodes) {
                    const prev = node.childNodes[offset - 1];
                    const next = node.childNodes[offset];
                    if (prev && prev.getAttribute && prev.getAttribute('data-paren-id')) return prev.getAttribute('data-paren-id');
                    if (next && next.getAttribute && next.getAttribute('data-paren-id')) return next.getAttribute('data-paren-id');
                }
                return null;
            }

            if (typeof document !== 'undefined' && document.addEventListener) {
                document.addEventListener('selectionchange', () => {
                    const sel = typeof window.getSelection === 'function' ? window.getSelection() : null;
                    if (!sel || !sel.rangeCount) return;
                    const anchor = sel.anchorNode;
                    if (!anchor || !viewerEl.contains(anchor)) {
                        if (caretParenId) { caretParenId = null; syncParenHighlight(); }
                        return;
                    }
                    const anchorEl = anchor.nodeType === 3 ? anchor.parentElement : anchor;
                    const rowTarget = anchorEl && anchorEl.closest ? anchorEl.closest('.out-row') : null;
                    if (rowTarget) {
                        const ln = Number(rowTarget.getAttribute('data-line'));
                        const codeEl = rowTarget.querySelector('.out-code');
                        let col = 1;
                        if (codeEl && typeof document.createRange === 'function') {
                            try {
                                const r = document.createRange();
                                r.setStart(codeEl, 0);
                                r.setEnd(anchor, sel.anchorOffset);
                                col = r.toString().length + 1;
                            } catch (err) { col = 1; }
                        }
                        if (ln !== activeLine) {
                            const prev = viewerEl.querySelector('.out-row.active');
                            if (prev) prev.classList.remove('active');
                            rowTarget.classList.add('active');
                            activeLine = ln;
                        }
                        activeCol = col;
                        updateCursorLabel();
                    }
                    const nextParen = findParenNearCaret(anchor, sel.anchorOffset);
                    if (nextParen !== caretParenId) {
                        caretParenId = nextParen;
                        syncParenHighlight();
                    }
                });
            }

            viewerEl.addEventListener('click', (e) => {
                const copyTarget = e.target && e.target.closest ? e.target.closest('[data-fold-copy]') : null;
                if (copyTarget) {
                    e.preventDefault();
                    e.stopPropagation();
                    copyFoldedBlock(Number(copyTarget.getAttribute('data-fold-copy')));
                    return;
                }
                const foldTarget = e.target && e.target.closest ? e.target.closest('[data-fold]') : null;
                if (foldTarget) {
                    e.preventDefault();
                    toggleFold(Number(foldTarget.getAttribute('data-fold')));
                    return;
                }
                const rowTarget = e.target && e.target.closest ? e.target.closest('.out-row') : null;
                if (rowTarget) {
                    const ln = Number(rowTarget.getAttribute('data-line'));
                    if (ln !== activeLine) {
                        const prev = viewerEl.querySelector('.out-row.active');
                        if (prev) prev.classList.remove('active');
                        rowTarget.classList.add('active');
                        activeLine = ln;
                        updateCursorLabel();
                    }
                }
            });

            return {
                setText,
                getText: () => rawText,
                renderHighlight,
                toggleFold,
                copyFoldedBlock,
                jumpToLine,
                getRanges: () => ranges,
                getFolded: () => folded
            };
        }

        const inCtrl = createEditorController(inEditor, inArea, $('in-gutter'), inHl, $('in-cursor'));
        const outViewer = createOutputViewer(outViewerEl, $('out-cursor'));

        function countInfo(text) {
            const lines = text ? text.split(/\r?\n/).length : 0;
            return text.length + '자 · ' + lines + '줄';
        }

        // ==========================================
        // 우측 탭 요약 분석 (결과 SQL 기준: 테이블 / 변수 / 함수 + 출현 라인)
        // ==========================================
        const BUILTIN_PKG_PREFIXES = new Set([
            'DBMS_OUTPUT', 'DBMS_SQL', 'DBMS_LOB', 'DBMS_UTILITY', 'DBMS_LOCK',
            'DBMS_RANDOM', 'DBMS_CRYPTO', 'DBMS_JOB', 'DBMS_SCHEDULER', 'DBMS_XMLGEN',
            'UTL_FILE', 'UTL_HTTP', 'UTL_RAW', 'UTL_SMTP', 'UTL_ENCODE', 'UTL_I18N',
            'HTP', 'HTF', 'OWA', 'OWA_UTIL', 'CTX_DDL', 'APEX_UTIL'
        ]);

        function extractDeclaredVarNames(tokens) {
            const declared = new Map(); // UPPER_NAME -> original text
            const isValidVarName = (tok) => {
                if (!tok || tok.type !== 'word') return false;
                const up = tok.up;
                if (HL_KW.has(up) || HL_TYPES.has(up) || PLSQL_BUILTINS.has(up) || PLSQL_EXCEPTIONS.has(up)) return false;
                if (['PROCEDURE', 'FUNCTION', 'PACKAGE', 'BODY', 'TYPE', 'SUBTYPE', 'PRAGMA', 'EXCEPTION', 'CONSTANT', 'CURSOR', 'RECORD', 'TABLE', 'INDEX', 'TRIGGER', 'BEGIN', 'END', 'DECLARE', 'IS', 'AS', 'IN', 'OUT', 'NOCOPY', 'RETURN', 'DEFAULT', 'FOR', 'WHILE', 'LOOP', 'IF', 'ELSE', 'ELSIF', 'WHEN', 'THEN', 'CASE', 'OPEN', 'FETCH', 'CLOSE', 'EXIT', 'CONTINUE', 'NULL'].indexOf(up) >= 0) return false;
                return /^[A-Za-z_][A-Za-z0-9_$#]*$/.test(tok.text);
            };
            const addVar = (tok) => {
                if (!isValidVarName(tok)) return;
                if (!declared.has(tok.up)) declared.set(tok.up, tok.text);
            };

            const sigTokens = [];
            for (let i = 0; i < tokens.length; i++) {
                const t = tokens[i];
                if (t.type !== 'lc' && t.type !== 'bc') sigTokens.push(t);
            }

            const n = sigTokens.length;
            let inParamList = false;
            let paramDepth = 0;
            let expectParamName = false;
            const blockStack = []; // 'decl' | 'body' | 'if' | 'loop' | 'case'

            const topPhase = () => {
                for (let s = blockStack.length - 1; s >= 0; s--) {
                    if (blockStack[s] === 'decl' || blockStack[s] === 'body') return blockStack[s];
                }
                return '';
            };

            let expectDeclName = false;
            let declParenDepth = 0;
            let inCursor = false;
            let skipDeclStmt = false;

            for (let i = 0; i < n; i++) {
                const t = sigTokens[i];
                const prev = i > 0 ? sigTokens[i - 1] : null;
                const prevUp = prev && prev.type === 'word' ? prev.up : '';
                const up = t.type === 'word' ? t.up : '';

                // 1) PROCEDURE/FUNCTION 파라미터 목록
                if ((prevUp === 'PROCEDURE' || prevUp === 'FUNCTION') && t.type === 'word') {
                    // 다음 토큰이 '('인지 탐색
                    let j = i + 1;
                    while (j + 1 < n && sigTokens[j].type === 'punct' && sigTokens[j].text === '.') j += 2;
                    if (sigTokens[j] && sigTokens[j].type === 'punct' && sigTokens[j].text === '(') {
                        inParamList = true;
                        paramDepth = 0;
                        expectParamName = false;
                        i = j - 1;
                        continue;
                    }
                }
                if (inParamList) {
                    if (t.type === 'punct' && t.text === '(') {
                        paramDepth++;
                        if (paramDepth === 1) expectParamName = true;
                        continue;
                    }
                    if (t.type === 'punct' && t.text === ')') {
                        paramDepth--;
                        if (paramDepth <= 0) { inParamList = false; expectParamName = false; }
                        continue;
                    }
                    if (paramDepth === 1) {
                        if (t.type === 'punct' && t.text === ',') { expectParamName = true; continue; }
                        if (expectParamName && t.type === 'word') {
                            addVar(t);
                            expectParamName = false;
                        }
                        continue;
                    }
                }

                // 2) FOR <rec> IN ... LOOP 루프 인덱스 변수
                if (up === 'FOR' && sigTokens[i + 1] && sigTokens[i + 1].type === 'word' &&
                    sigTokens[i + 2] && sigTokens[i + 2].type === 'word' && sigTokens[i + 2].up === 'IN') {
                    addVar(sigTokens[i + 1]);
                }

                // 3) DECLARE / IS / AS 선언부 진입
                if (up === 'DECLARE') {
                    blockStack.push('decl');
                    expectDeclName = true;
                    declParenDepth = 0;
                    skipDeclStmt = false;
                    inCursor = false;
                    continue;
                }
                if ((up === 'IS' || up === 'AS') && topPhase() !== 'decl' && declParenDepth === 0) {
                    // PROCEDURE / FUNCTION 헤더 뒤 IS/AS
                    let k = i - 1;
                    let foundSub = false;
                    let pd = 0;
                    while (k >= 0 && k >= i - 40) {
                        const tk = sigTokens[k];
                        if (tk.type === 'punct' && tk.text === ')') pd++;
                        else if (tk.type === 'punct' && tk.text === '(') pd = Math.max(0, pd - 1);
                        else if (pd === 0 && tk.type === 'punct' && tk.text === ';') break;
                        else if (pd === 0 && tk.type === 'word') {
                            if (tk.up === 'PROCEDURE' || tk.up === 'FUNCTION' || tk.up === 'PACKAGE' || tk.up === 'TRIGGER') {
                                foundSub = true;
                                break;
                            }
                            if (tk.up === 'CURSOR' || tk.up === 'TYPE' || tk.up === 'SUBTYPE' || tk.up === 'VIEW' || tk.up === 'CREATE') {
                                if (tk.up === 'CURSOR' || tk.up === 'TYPE' || tk.up === 'SUBTYPE' || tk.up === 'VIEW') break;
                            }
                        }
                        k--;
                    }
                    if (foundSub) {
                        blockStack.push('decl');
                        expectDeclName = true;
                        declParenDepth = 0;
                        skipDeclStmt = false;
                        inCursor = false;
                        continue;
                    }
                }

                if (up === 'BEGIN') {
                    if (topPhase() === 'decl') {
                        for (let s = blockStack.length - 1; s >= 0; s--) {
                            if (blockStack[s] === 'decl') { blockStack[s] = 'body'; break; }
                        }
                    } else {
                        blockStack.push('body');
                    }
                    expectDeclName = false;
                    inCursor = false;
                    skipDeclStmt = false;
                    continue;
                }
                if (up === 'IF' && prevUp !== 'END') { blockStack.push('if'); continue; }
                if (up === 'LOOP' && prevUp !== 'END') { blockStack.push('loop'); continue; }
                if (up === 'CASE' && prevUp !== 'END') { blockStack.push('case'); continue; }
                if (up === 'END') {
                    const next = sigTokens[i + 1];
                    const nextUp = next && next.type === 'word' ? next.up : '';
                    if (nextUp === 'IF') {
                        for (let s = blockStack.length - 1; s >= 0; s--) { if (blockStack[s] === 'if') { blockStack.splice(s, 1); break; } }
                        i++; continue;
                    }
                    if (nextUp === 'LOOP') {
                        for (let s = blockStack.length - 1; s >= 0; s--) { if (blockStack[s] === 'loop') { blockStack.splice(s, 1); break; } }
                        i++; continue;
                    }
                    if (nextUp === 'CASE') {
                        for (let s = blockStack.length - 1; s >= 0; s--) { if (blockStack[s] === 'case') { blockStack.splice(s, 1); break; } }
                        i++; continue;
                    }
                    for (let s = blockStack.length - 1; s >= 0; s--) {
                        if (blockStack[s] === 'body' || blockStack[s] === 'decl') { blockStack.splice(s, 1); break; }
                    }
                    expectDeclName = topPhase() === 'decl';
                    continue;
                }

                // 4) 선언부 내부 변수명 파싱
                if (topPhase() === 'decl') {
                    if (t.type === 'punct' && t.text === '(') { declParenDepth++; continue; }
                    if (t.type === 'punct' && t.text === ')') { declParenDepth = Math.max(0, declParenDepth - 1); continue; }
                    if (declParenDepth > 0) continue;
                    if (t.type === 'punct' && t.text === ';') {
                        expectDeclName = true;
                        inCursor = false;
                        skipDeclStmt = false;
                        continue;
                    }
                    if (skipDeclStmt || inCursor) continue;
                    if (expectDeclName && t.type === 'word') {
                        if (up === 'CURSOR') {
                            inCursor = true;
                            expectDeclName = false;
                            if (sigTokens[i + 1] && sigTokens[i + 1].type === 'word') addVar(sigTokens[i + 1]);
                            continue;
                        }
                        if (up === 'TYPE' || up === 'SUBTYPE' || up === 'PRAGMA' || up === 'PROCEDURE' || up === 'FUNCTION') {
                            skipDeclStmt = true;
                            expectDeclName = false;
                            continue;
                        }
                        // 예외 선언 (`e_custom EXCEPTION;`) 제외
                        const next = sigTokens[i + 1];
                        if (next && next.type === 'word' && next.up === 'EXCEPTION') {
                            skipDeclStmt = true;
                            expectDeclName = false;
                            continue;
                        }
                        addVar(t);
                        expectDeclName = false;
                    }
                }
            }
            return declared;
        }

        function analyzeSqlSummary(sql, preTokenized) {
            const text = String(sql || '');
            if (!text.trim()) return { tables: [], vars: [], bindParams: [], funcs: [], crud: [], warnings: [] };
            const lineOf = createLineOf(text);

            const { tokens, warnings } = preTokenized || tokenize(text);
            const declaredVarNames = extractDeclaredVarNames(tokens);
            const tableMap = new Map();
            const varMap = new Map();
            const bindMap = new Map();
            const funcMap = new Map();
            const crudMap = new Map();
            let posParamIdx = 0;
            let depth = 0;
            let minDepth = 0;
            const inFrom = [false];
            let expectTable = false;
            let tableMode = 'L';
            let inInsertSelect = false;
            let prevUp = '';
            let prevSig = null;

            const pushEntry = (map, key, name, line, prefix, extra) => {
                let entry = map.get(key);
                if (!entry) {
                    entry = Object.assign({ key, name, count: 0, lines: [] }, extra || {});
                    map.set(key, entry);
                }
                entry.count++;
                entry.lines.push({ line, prefix });
            };

            const sortEntries = (map) => Array.from(map.values()).sort((a, b) => {
                if (b.count !== a.count) return b.count - a.count;
                return String(a.name).localeCompare(String(b.name), 'ko');
            });

            for (let i = 0; i < tokens.length; i++) {
                const t = tokens[i];
                if (t.type === 'lc' || t.type === 'bc') continue;
                const ln = lineOf(t.start);

                // 바인드 변수 (치환 패널 전용 보관)
                if (t.type === 'param') {
                    if (t.text === '?') posParamIdx++;
                    const meta = normalizeParamToken(t.text, posParamIdx);
                    pushEntry(bindMap, meta.key, meta.label, ln, 'L', { rawType: meta.rawType });
                    prevSig = t;
                    prevUp = '';
                    continue;
                }

                // 1) 선언된 변수 출현 추적 (rec.col 의 .col 속성 제외)
                if (t.type === 'word' && declaredVarNames.has(t.up) && !(prevSig && prevSig.type === 'punct' && prevSig.text === '.')) {
                    pushEntry(varMap, t.up, declaredVarNames.get(t.up), ln, 'L');
                }

                if (t.type === 'punct') {
                    if (t.text === '(') {
                        depth++;
                        inFrom[depth] = false;
                        expectTable = false;
                    } else if (t.text === ')') {
                        depth--;
                        if (depth < minDepth) minDepth = depth;
                        expectTable = false;
                    } else if (t.text === ';') {
                        inFrom[depth] = false;
                        expectTable = false;
                        tableMode = 'L';
                        inInsertSelect = false;
                    } else if (t.text === ',') {
                        if (inFrom[depth]) {
                            expectTable = true;
                            tableMode = 'S';
                        }
                    }
                    prevSig = t;
                    prevUp = '';
                    continue;
                }

                if (t.type !== 'word' && t.type !== 'qid') {
                    prevSig = t;
                    prevUp = '';
                    continue;
                }

                const up = t.type === 'word' ? t.up : '';
                if (t.type === 'word') {
                    // 최상위 CRUD 문장 시작 집계 (SELECT는 중첩/서브쿼리/INSERT..SELECT/UNION 후속 제외)
                    if (depth === 0) {
                        if (up === 'INSERT') {
                            pushEntry(crudMap, 'INSERT', 'INSERT', ln, 'C');
                            inInsertSelect = true;
                        } else if (up === 'UPDATE' && prevUp !== 'FOR') {
                            pushEntry(crudMap, 'UPDATE', 'UPDATE', ln, 'U');
                        } else if (up === 'DELETE' && prevUp !== 'ON') {
                            pushEntry(crudMap, 'DELETE', 'DELETE', ln, 'D');
                        } else if (up === 'SELECT') {
                            const afterSetOp = prevUp === 'UNION' || prevUp === 'ALL' || prevUp === 'INTERSECT' || prevUp === 'MINUS';
                            if (!inInsertSelect && !afterSetOp) {
                                pushEntry(crudMap, 'SELECT', 'SELECT', ln, 'S');
                            }
                        } else if (up === 'VALUES' && inInsertSelect) {
                            inInsertSelect = false;
                        }
                    }

                    if (up === 'FROM') {
                        if (prevUp === 'DELETE') {
                            inFrom[depth] = false;
                            expectTable = true;
                            tableMode = 'D';
                        } else {
                            inFrom[depth] = true;
                            expectTable = true;
                            tableMode = 'S';
                        }
                        prevUp = up;
                        prevSig = t;
                        continue;
                    }
                    if (up === 'JOIN' || up === 'USING') {
                        expectTable = true;
                        tableMode = 'S';
                        prevUp = up;
                        prevSig = t;
                        continue;
                    }
                    if (up === 'UPDATE') {
                        const skip = prevUp === 'FOR';
                        if (!skip) { expectTable = true; tableMode = 'U'; }
                        prevUp = up;
                        prevSig = t;
                        continue;
                    }
                    if (up === 'DELETE') {
                        const skip = prevUp === 'ON';
                        if (!skip) { expectTable = true; tableMode = 'D'; }
                        prevUp = up;
                        prevSig = t;
                        continue;
                    }
                    if (up === 'INTO' && prevUp === 'INSERT') {
                        expectTable = true;
                        tableMode = 'C';
                        prevUp = up;
                        prevSig = t;
                        continue;
                    }
                    if (up === 'INTO' && prevUp === 'MERGE') {
                        expectTable = true;
                        tableMode = 'U';
                        prevUp = up;
                        prevSig = t;
                        continue;
                    }
                    if (up === 'TRUNCATE') {
                        tableMode = 'D';
                        prevUp = up;
                        prevSig = t;
                        continue;
                    }
                    if (up === 'TABLE' && (prevUp === 'CREATE' || prevUp === 'ALTER' || prevUp === 'DROP' || prevUp === 'TRUNCATE')) {
                        expectTable = true;
                        tableMode = prevUp === 'TRUNCATE' ? 'D' : 'L';
                        prevUp = up;
                        prevSig = t;
                        continue;
                    }
                    if (['WHERE', 'GROUP', 'ORDER', 'HAVING', 'SET', 'VALUES', 'UNION', 'INTERSECT', 'MINUS', 'START', 'CONNECT', 'SELECT', 'ON'].indexOf(up) >= 0) {
                        inFrom[depth] = false;
                        expectTable = false;
                        prevUp = up;
                        prevSig = t;
                        continue;
                    }
                }

                // 2) 테이블 감지 (C/U/D/S/L)
                if (expectTable && (t.type === 'qid' || !HL_KW.has(up))) {
                    let name = t.text;
                    let endIdx = i;
                    while (tokens[endIdx + 1] && tokens[endIdx + 1].type === 'punct' && tokens[endIdx + 1].text === '.' &&
                        tokens[endIdx + 2] && (tokens[endIdx + 2].type === 'word' || tokens[endIdx + 2].type === 'qid')) {
                        name += '.' + tokens[endIdx + 2].text;
                        endIdx += 2;
                    }
                    pushEntry(tableMap, name.toUpperCase(), name, ln, tableMode || 'L');
                    expectTable = false;
                    i = endIdx;
                    prevSig = tokens[endIdx];
                    prevUp = '';
                    continue;
                }

                // 3) 사용자정의 프로시저 / 함수 감지 (P/F/L)
                if (t.type === 'word' && !HL_KW.has(up) && !HL_TYPES.has(up) && !PLSQL_EXCEPTIONS.has(up)) {
                    let name = t.text;
                    let lastPart = t.text;
                    let firstPart = t.up;
                    let endIdx = i;
                    while (tokens[endIdx + 1] && tokens[endIdx + 1].type === 'punct' && tokens[endIdx + 1].text === '.' &&
                        tokens[endIdx + 2] && (tokens[endIdx + 2].type === 'word' || tokens[endIdx + 2].type === 'qid')) {
                        name += '.' + tokens[endIdx + 2].text;
                        lastPart = tokens[endIdx + 2].text;
                        endIdx += 2;
                    }
                    const nextIdx = nextSigIdx(tokens, endIdx + 1);
                    const isCall = nextIdx >= 0 && tokens[nextIdx].type === 'punct' && tokens[nextIdx].text === '(';
                    const isDecl = prevUp === 'PROCEDURE' || prevUp === 'FUNCTION';
                    const isSeqOrAttr = /\.(NEXTVAL|CURRVAL|TYPE|ROWTYPE|FOUND|NOTFOUND|ROWCOUNT|ISOPEN|COUNT|FIRST|LAST|NEXT|PRIOR|EXISTS|DELETE|EXTEND|TRIM)$/i.test(name);
                    const lastUp = lastPart.replace(/^"|"$/g, '').toUpperCase();
                    const isBuiltinPkg = name.includes('.') && BUILTIN_PKG_PREFIXES.has(firstPart);
                    const isBuiltinFn = HL_FNS.has(lastUp) || PLSQL_BUILTINS.has(lastUp);
                    const prevBlocksFn = prevUp === 'TABLE' || prevUp === 'INTO' || prevUp === 'FROM' || prevUp === 'JOIN' ||
                        prevUp === 'UPDATE' || prevUp === 'DELETE' || prevUp === 'VALUES' || prevUp === 'TYPE' ||
                        prevUp === 'SUBTYPE' || prevUp === 'INDEX' || prevUp === 'RECORD' || prevUp === 'VIEW' || prevUp === 'SEQUENCE';

                    if ((isCall || isDecl) && !isSeqOrAttr && !isBuiltinPkg && !isBuiltinFn && !prevBlocksFn) {
                        const firstCh = lastUp.charAt(0);
                        const prefix = firstCh === 'P' ? 'P' : (firstCh === 'F' ? 'F' : 'L');
                        pushEntry(funcMap, name.toUpperCase(), name, ln, prefix);
                    }
                    i = endIdx;
                    prevSig = tokens[endIdx];
                    prevUp = '';
                    continue;
                }

                prevSig = t;
                prevUp = up;
            }

            const outWarnings = warnings.slice();
            if (depth > 0) outWarnings.push('닫히지 않은 괄호 "(" 가 ' + depth + '개 있습니다.');
            if (minDepth < 0) outWarnings.push('짝이 없는 닫는 괄호 ")" 가 ' + (-minDepth) + '개 있습니다.');

            return {
                tables: sortEntries(tableMap),
                vars: sortEntries(varMap),
                bindParams: sortEntries(bindMap),
                funcs: sortEntries(funcMap),
                crud: sortEntries(crudMap),
                warnings: outWarnings
            };
        }

        // ==========================================
        // 사전(Dictionary) 상태·저장·인라인 주석 엔진
        // (STORAGE_KEY JSON 미포함, 상단 초기화 시에도 유지)
        // ==========================================
        let dictEntries = [{ key: '', value: '' }];
        let dictApplied = true; // 기본 적용
        let dictCollapsed = true; // 기본 접힘
        let dictLastMatchCount = 0;
        let dictResetTimer = null;
        let lastCleanSql = '';
        let lastCleanTokenized = null;
        let lastSummary = null;
        let lastRes = null;

        function loadDict() {
            const saved = loadJson(DICT_STORAGE_KEY, null);
            if (!saved || typeof saved !== 'object') {
                dictEntries = [{ key: '', value: '' }];
                return;
            }
            const list = Array.isArray(saved.entries) ? saved.entries : [];
            const clean = list
                .filter((it) => it && typeof it === 'object')
                .map((it) => ({
                    key: String(it.key == null ? '' : it.key),
                    value: String(it.value == null ? '' : it.value)
                }));
            dictEntries = clean.length ? clean : [{ key: '', value: '' }];
            if (typeof saved.collapsed === 'boolean') dictCollapsed = saved.collapsed;
        }

        function saveDict() {
            const toSave = dictEntries.filter((it) => it.key.trim() !== '' || it.value.trim() !== '');
            saveJson(DICT_STORAGE_KEY, { entries: toSave, collapsed: dictCollapsed });
        }

        function sanitizeDictValue(val) {
            return String(val == null ? '' : val)
                .replace(/\s*\r?\n\s*/g, ' ')
                .replace(/\*\//g, '* /')
                .trim();
        }

        function buildDictMap(entries) {
            const map = new Map();
            const list = Array.isArray(entries) ? entries : [];
            for (let i = 0; i < list.length; i++) {
                const k = String(list[i].key || '').trim();
                const v = sanitizeDictValue(list[i].value);
                if (!k || !v) continue;
                map.set(k.toUpperCase(), v);
            }
            return map;
        }

        function applyDictAnnotations(sql, entries, preTokenized) {
            const text = String(sql || '');
            const dictMap = buildDictMap(entries);
            if (!text || !dictMap.size) {
                return { text, matchCount: 0, offsets: new Set() };
            }
            const { tokens } = preTokenized || tokenize(text);
            if (!tokens.length) {
                return { text, matchCount: 0, offsets: new Set() };
            }
            const offsets = new Set();
            let out = '';
            let last = 0;
            let matchCount = 0;

            const appendMatch = (endPos, desc) => {
                out += text.slice(last, endPos);
                const cmtStart = out.length + 1;
                out += ' /* ' + desc + ' */';
                offsets.add(cmtStart);
                last = endPos;
                matchCount++;
            };

            for (let i = 0; i < tokens.length; i++) {
                const t = tokens[i];
                if (t.type === 'lc' || t.type === 'bc') continue;

                // 1) 스키마/패키지 한정명 (A.B) 우선 매칭
                if (
                    t.type === 'word' &&
                    i + 2 < tokens.length &&
                    tokens[i + 1].type === 'punct' && tokens[i + 1].text === '.' &&
                    tokens[i + 2].type === 'word'
                ) {
                    const qualKey = (t.text + '.' + tokens[i + 2].text).toUpperCase();
                    const qualVal = dictMap.get(qualKey);
                    if (qualVal) {
                        appendMatch(tokens[i + 2].end, qualVal);
                        i += 2;
                        continue;
                    }
                }

                // 2) 단일 식별자/키워드/함수명
                if (t.type === 'word') {
                    const desc = dictMap.get(t.text.toUpperCase());
                    if (desc) appendMatch(t.end, desc);
                    continue;
                }

                // 3) 큰따옴표 식별자 ("TB_EMP")
                if (t.type === 'qid' && t.text.length >= 2) {
                    const inner = t.text.slice(1, -1).replace(/""/g, '"').trim().toUpperCase();
                    const desc = dictMap.get(inner) || dictMap.get(t.text.toUpperCase());
                    if (desc) appendMatch(t.end, desc);
                    continue;
                }

                // 4) 코드 리터럴 ('A01', N'A01') 완전 일치 매칭
                if (t.type === 'str' && t.text.length >= 2) {
                    let rawInner = null;
                    if (t.text[0] === "'") {
                        rawInner = t.text.slice(1, -1).replace(/''/g, "'");
                    } else if ((t.text[0] === 'n' || t.text[0] === 'N') && t.text[1] === "'") {
                        rawInner = t.text.slice(2, -1).replace(/''/g, "'");
                    }
                    if (rawInner !== null) {
                        const desc = dictMap.get(rawInner.toUpperCase());
                        if (desc) appendMatch(t.end, desc);
                    }
                    continue;
                }

                // 5) 바인드/치환 변수 (:emp_id, #{empId})
                if (t.type === 'param') {
                    const desc = dictMap.get(t.text.toUpperCase());
                    if (desc) appendMatch(t.end, desc);
                }
            }
            out += text.slice(last);
            return { text: out, matchCount, offsets };
        }

        function isDictHeaderRow(row) {
            if (!row || !row.length) return false;
            const c0 = String(row[0] || '').trim().toLowerCase();
            const c1 = String(row[1] || '').trim().toLowerCase();
            const kSet = new Set(['변수', '키', 'key', 'var', 'variable', 'name', '항목', '코드']);
            const vSet = new Set(['내용', '설명', '값', 'value', 'desc', 'description', 'comment', '비고']);
            return kSet.has(c0) && vSet.has(c1);
        }

        function pasteDictTsv(rawText, startRow, startCol) {
            const parsed = parseTsv(rawText);
            if (!parsed.length) return 0;
            // Excel 끝 개행으로 생기는 마지막 빈 줄 제거
            while (parsed.length && parsed[parsed.length - 1].every((c) => String(c || '').trim() === '')) {
                parsed.pop();
            }
            if (!parsed.length) return 0;
            let rows = parsed;
            if (isDictHeaderRow(rows[0])) {
                rows = rows.slice(1);
            }
            if (!rows.length) return 0;

            const baseRow = Math.max(0, startRow | 0);
            const baseCol = startCol === 1 ? 1 : 0;
            let updated = 0;

            for (let r = 0; r < rows.length; r++) {
                const src = rows[r];
                const idx = baseRow + r;
                while (dictEntries.length <= idx) {
                    dictEntries.push({ key: '', value: '' });
                }
                if (src.length >= 2) {
                    const k = String(src[0] == null ? '' : src[0]).trim();
                    const v = String(src[1] == null ? '' : src[1]).trim();
                    if (baseCol === 0) {
                        dictEntries[idx].key = k;
                        dictEntries[idx].value = v;
                    } else {
                        dictEntries[idx].value = k;
                    }
                    updated++;
                } else if (src.length === 1) {
                    const cellVal = String(src[0] == null ? '' : src[0]).trim();
                    if (baseCol === 0) dictEntries[idx].key = cellVal;
                    else dictEntries[idx].value = cellVal;
                    updated++;
                }
            }
            if (!dictEntries.length) dictEntries.push({ key: '', value: '' });
            saveDict();
            return updated;
        }

        function lookupDictDesc(name, dictMap) {
            if (!dictMap || !dictMap.size) return '';
            const raw = String(name || '').trim().toUpperCase();
            if (!raw) return '';
            if (dictMap.has(raw)) return dictMap.get(raw);
            const dotIdx = raw.lastIndexOf('.');
            if (dotIdx >= 0 && dotIdx + 1 < raw.length) {
                const tail = raw.slice(dotIdx + 1);
                if (dictMap.has(tail)) return dictMap.get(tail);
            }
            return '';
        }

        function applyDictToOutput(silent) {
            if (!lastCleanSql) {
                dictLastMatchCount = 0;
                outViewer.setText('');
                renderDictionary();
                if (lastSummary) renderInspector(lastSummary, lastRes);
                return;
            }
            if (dictApplied) {
                const ann = applyDictAnnotations(lastCleanSql, dictEntries, lastCleanTokenized);
                dictLastMatchCount = ann.matchCount;
                outViewer.setText(ann.text, lastCleanTokenized, lastCleanSql, ann.offsets);
                if (!silent) {
                    showToast(ann.matchCount > 0
                        ? '사전 주석 ' + ann.matchCount + '건을 적용했습니다.'
                        : '일치하는 사전 항목이 없습니다.');
                }
            } else {
                dictLastMatchCount = 0;
                outViewer.setText(lastCleanSql, lastCleanTokenized);
                if (!silent) showToast('사전 주석 표시를 해제했습니다.');
            }
            renderDictionary();
            if (lastSummary) renderInspector(lastSummary, lastRes);
        }

        function ensureInspectorSections() {
            let dictSec = $('dict-section');
            let sumSec = $('summary-section');
            if (!dictSec || !sumSec) {
                inspectorContent.innerHTML = '<div id="dict-section"></div><div id="summary-section"></div>';
                dictSec = $('dict-section');
                sumSec = $('summary-section');
            }
            return { dictSec, sumSec };
        }

        function getValidDictCount() {
            return buildDictMap(dictEntries).size;
        }

        function renderDictionary() {
            const { dictSec } = ensureInspectorSections();
            if (!dictSec) return;
            const validCount = getValidDictCount();
            const badgeText = dictApplied
                ? (validCount + '건 · 적용 ' + dictLastMatchCount)
                : (validCount + '건');

            const rowsHtml = dictEntries.map((row, idx) => {
                const kVal = String(row.key || '');
                const vVal = String(row.value || '');
                return '<tr data-dict-row="' + idx + '">' +
                    '<td><div class="dict-cell col-key' + (kVal ? '' : ' is-empty') + '" tabindex="0" data-dict-cell="' + idx + ':0" title="더블클릭 수정 · 엑셀 붙여넣기">' + (kVal ? escapeHtml(kVal) : '변수') + '</div></td>' +
                    '<td><div class="dict-cell col-val' + (vVal ? '' : ' is-empty') + '" tabindex="0" data-dict-cell="' + idx + ':1" title="더블클릭 수정 · 엑셀 붙여넣기">' + (vVal ? escapeHtml(vVal) : '내용') + '</div></td>' +
                    '<td><button type="button" class="dict-row-del" data-dict-del="' + idx + '" title="행 삭제" aria-label="행 삭제">&times;</button></td>' +
                    '</tr>';
            }).join('');

            dictSec.innerHTML =
                '<div class="dict-panel' + (dictCollapsed ? ' is-collapsed' : '') + '" id="dict-panel">' +
                '<div class="dict-header">' +
                '<span class="dict-title">' + SPCommon.iconSvg('ic-menu-book') + '사전<span class="dict-badge' + (dictApplied ? ' is-applied' : '') + '">' + badgeText + '</span></span>' +
                '<div class="dict-actions">' +
                '<button type="button" id="btn-dict-reset" title="사전 데이터 초기화">초기화</button>' +
                '<button type="button" id="btn-dict-apply" class="' + (dictApplied ? 'is-active' : '') + '" title="SQL 결과에 사전 주석(/* 내용 */) 표시">적용</button>' +
                '<button type="button" id="btn-dict-clear" ' + (dictApplied ? '' : 'disabled') + ' title="사전 주석 표시 해제">해제</button>' +
                '<button type="button" id="btn-dict-toggle" title="사전 패널 ' + (dictCollapsed ? '펼치기' : '접기') + '">' +
                SPCommon.iconSvg(dictCollapsed ? 'ic-unfold-more' : 'ic-unfold-less', 'icon-sm') +
                (dictCollapsed ? '펼치기' : '접기') + '</button>' +
                '</div></div>' +
                '<div class="dict-body">' +
                '<div class="dict-grid-wrap" id="dict-grid-wrap">' +
                '<table class="dict-grid" aria-label="사전 변수 매핑">' +
                '<thead><tr><th class="col-key">변수</th><th>내용</th><th class="col-del" aria-label="삭제"></th></tr></thead>' +
                '<tbody>' + rowsHtml + '</tbody>' +
                '</table></div>' +
                '<div class="dict-footer">' +
                '<button type="button" id="btn-dict-add-row" title="빈 행 추가">' + SPCommon.iconSvg('ic-add', 'icon-sm') + '행 추가</button>' +
                '<span>더블클릭 수정 · 엑셀 Ctrl+V</span>' +
                '</div></div></div>';

            const bindBtn = (id, fn) => {
                const el = $(id);
                if (el) el.addEventListener('click', fn);
            };

            bindBtn('btn-dict-toggle', () => {
                dictCollapsed = !dictCollapsed;
                saveDict();
                renderDictionary();
            });

            bindBtn('btn-dict-apply', () => {
                if (!getValidDictCount()) {
                    showToast('적용할 사전 항목(변수·내용)을 먼저 입력해 주세요.');
                    if (dictCollapsed) {
                        dictCollapsed = false;
                        renderDictionary();
                    }
                    return;
                }
                dictApplied = true;
                applyDictToOutput(false);
            });

            bindBtn('btn-dict-clear', () => {
                dictApplied = false;
                applyDictToOutput(false);
            });

            bindBtn('btn-dict-reset', () => {
                const btn = $('btn-dict-reset');
                if (!btn) return;
                if (btn.classList.contains('confirming')) {
                    clearTimeout(dictResetTimer);
                    dictEntries = [{ key: '', value: '' }];
                    dictApplied = false;
                    dictLastMatchCount = 0;
                    saveDict();
                    applyDictToOutput(true);
                    showToast('사전 데이터를 초기화했습니다.');
                    return;
                }
                btn.classList.add('confirming');
                btn.textContent = '확인?';
                clearTimeout(dictResetTimer);
                dictResetTimer = setTimeout(() => {
                    const cur = $('btn-dict-reset');
                    if (cur) {
                        cur.classList.remove('confirming');
                        cur.textContent = '초기화';
                    }
                }, 2500);
            });

            bindBtn('btn-dict-add-row', () => {
                dictEntries.push({ key: '', value: '' });
                saveDict();
                renderDictionary();
                const target = dictSec.querySelector('[data-dict-cell="' + (dictEntries.length - 1) + ':0"]');
                if (target && target.focus) target.focus();
            });

            dictSec.querySelectorAll('[data-dict-del]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const idx = Number(btn.getAttribute('data-dict-del'));
                    if (Number.isNaN(idx)) return;
                    dictEntries.splice(idx, 1);
                    if (!dictEntries.length) dictEntries.push({ key: '', value: '' });
                    saveDict();
                    if (dictApplied) applyDictToOutput(true);
                    else renderDictionary();
                });
            });

            const startCellEdit = (cellEl) => {
                const rawAttr = cellEl.getAttribute('data-dict-cell');
                if (!rawAttr || cellEl.querySelector('.dict-cell-input')) return;
                const [rStr, cStr] = rawAttr.split(':');
                const rowIdx = Number(rStr);
                const colIdx = Number(cStr);
                if (!dictEntries[rowIdx]) return;
                const field = colIdx === 0 ? 'key' : 'value';
                const prevVal = String(dictEntries[rowIdx][field] || '');
                const input = document.createElement('input');
                input.type = 'text';
                input.className = 'dict-cell-input ' + (colIdx === 0 ? 'col-key' : 'col-val');
                input.value = prevVal;
                cellEl.classList.remove('is-empty');
                cellEl.textContent = '';
                cellEl.appendChild(input);
                if (input.focus) input.focus();
                if (input.select) input.select();

                let finished = false;
                const finish = (commit, moveDir) => {
                    if (finished) return;
                    finished = true;
                    if (commit) {
                        const nextVal = String(input.value || '').trim();
                        if (nextVal !== prevVal) {
                            dictEntries[rowIdx][field] = nextVal;
                            saveDict();
                            if (dictApplied) {
                                applyDictToOutput(true);
                            }
                        }
                    }
                    renderDictionary();
                    if (moveDir) {
                        let nr = rowIdx;
                        let nc = colIdx + moveDir;
                        if (nc > 1) { nc = 0; nr++; }
                        else if (nc < 0) { nc = 1; nr--; }
                        if (nr >= dictEntries.length) {
                            dictEntries.push({ key: '', value: '' });
                            saveDict();
                            renderDictionary();
                        }
                        if (nr >= 0) {
                            const nextCell = dictSec.querySelector('[data-dict-cell="' + nr + ':' + nc + '"]');
                            if (nextCell && nextCell.focus) nextCell.focus();
                        }
                    }
                };

                input.addEventListener('blur', () => finish(true, 0));
                input.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        finish(true, 0);
                    } else if (e.key === 'Escape') {
                        e.preventDefault();
                        finish(false, 0);
                    } else if (e.key === 'Tab') {
                        e.preventDefault();
                        finish(true, e.shiftKey ? -1 : 1);
                    }
                });
            };

            dictSec.querySelectorAll('[data-dict-cell]').forEach((cellEl) => {
                cellEl.addEventListener('dblclick', () => startCellEdit(cellEl));
                cellEl.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === 'F2') {
                        e.preventDefault();
                        startCellEdit(cellEl);
                    }
                });
                cellEl.addEventListener('paste', (e) => {
                    if (cellEl.querySelector('.dict-cell-input')) return;
                    const text = e.clipboardData ? e.clipboardData.getData('text/plain') : '';
                    if (!text) return;
                    e.preventDefault();
                    e.stopPropagation();
                    const [rStr, cStr] = (cellEl.getAttribute('data-dict-cell') || '0:0').split(':');
                    const cnt = pasteDictTsv(text, Number(rStr), Number(cStr));
                    if (cnt > 0) {
                        showToast('사전 ' + cnt + '행을 붙여넣었습니다.');
                        if (dictApplied) applyDictToOutput(true);
                        else renderDictionary();
                    }
                });
            });

            const wrap = $('dict-grid-wrap');
            if (wrap) {
                wrap.addEventListener('paste', (e) => {
                    if (e.target && e.target.classList && e.target.classList.contains('dict-cell-input')) return;
                    const text = e.clipboardData ? e.clipboardData.getData('text/plain') : '';
                    if (!text) return;
                    e.preventDefault();
                    const cnt = pasteDictTsv(text, dictEntries.length === 1 && !dictEntries[0].key && !dictEntries[0].value ? 0 : dictEntries.length, 0);
                    if (cnt > 0) {
                        showToast('사전 ' + cnt + '행을 붙여넣었습니다.');
                        if (dictApplied) applyDictToOutput(true);
                        else renderDictionary();
                    }
                });
            }
        }

        // 우측 탭 UI 상태 (재렌더 시 유지, 라인 기본 접기)
        let activeSummaryTab = 'tables'; // 'tables' | 'vars' | 'funcs' | 'crud'
        const expandedSummaryItems = {
            tables: new Set(),
            vars: new Set(),
            funcs: new Set(),
            crud: new Set()
        };

        function buildSummaryTabHtml(tabKey, items, emptyMsg, dictMap) {
            if (!items.length) {
                return '<div class="link-empty">' + escapeHtml(emptyMsg) + '</div>';
            }
            const showDict = dictMap && dictMap.size > 0 && (tabKey === 'tables' || tabKey === 'vars' || tabKey === 'funcs');
            const expSet = expandedSummaryItems[tabKey];
            const rows = items.map((it) => {
                const isCollapsed = !expSet.has(it.key);
                const visibleLines = isCollapsed ? it.lines.slice(0, 1) : it.lines;
                const canFold = it.lines.length > 1;
                const linesHtml = visibleLines.map((loc, idx) => {
                    const pfx = loc.prefix || 'L';
                    const pfxCls = pfx !== 'L' ? (' pfx-' + pfx) : '';
                    const foldBtn = (idx === 0 && canFold)
                        ? '<button type="button" class="summary-fold-btn" data-sum-fold="' + escapeHtml(it.key) + '" title="' + (isCollapsed ? '출현 라인 펼치기 (' + it.lines.length + '건)' : '출현 라인 접기') + '" aria-label="' + (isCollapsed ? '펼치기' : '접기') + '">' + (isCollapsed ? '&#9656;' : '&#9662;') + '</button>'
                        : '';
                    return '<div class="summary-line-row">' +
                        '<button type="button" class="summary-line-btn" data-jump="' + loc.line + '" title="L' + (loc.line + 1) + ' 위치로 이동">' +
                        '<span class="ln-pfx' + pfxCls + '">' + escapeHtml(pfx) + '</span>' +
                        '<span>L' + (loc.line + 1) + '</span></button>' +
                        foldBtn +
                        '</div>';
                }).join('');
                const hiddenCnt = isCollapsed && canFold ? (it.lines.length - 1) : 0;
                const moreHtml = hiddenCnt > 0 ? '<div class="summary-more-hint">외 ' + hiddenCnt + '곳 숨김</div>' : '';
                const dictDesc = showDict ? lookupDictDesc(it.name, dictMap) : '';
                const nameHtml = dictDesc
                    ? '<div class="summary-name-cell">' +
                      '<button type="button" class="summary-name-btn" data-copy="' + escapeHtml(it.name) + '" title="클릭하여 복사: ' + escapeHtml(it.name) + '">' + escapeHtml(it.name) + '</button>' +
                      '<div class="summary-dict-desc" title="' + escapeHtml(dictDesc) + '">' + escapeHtml(dictDesc) + '</div>' +
                      '</div>'
                    : '<button type="button" class="summary-name-btn" data-copy="' + escapeHtml(it.name) + '" title="클릭하여 복사: ' + escapeHtml(it.name) + '">' + escapeHtml(it.name) + '</button>';

                return '<div class="summary-row">' +
                    nameHtml +
                    '<div class="col-cnt"><span class="summary-cnt">' + it.count + '</span></div>' +
                    '<div class="summary-lines">' + linesHtml + moreHtml + '</div>' +
                    '</div>';
            }).join('');

            return '<div class="summary-table">' +
                '<div class="summary-head"><span>이름</span><span class="col-cnt">횟수</span><span>라인</span></div>' +
                '<div class="summary-body">' + rows + '</div>' +
                '</div>';
        }

        function renderInspector(summary, res) {
            lastSummary = summary;
            lastRes = res;
            const activeDictMap = dictApplied ? buildDictMap(dictEntries) : null;
            const tabData = {
                tables: { label: '테이블', items: summary.tables, empty: '감지된 테이블이 없습니다.' },
                vars: { label: '변수', items: summary.vars, empty: '선언된 변수가 없습니다.' },
                funcs: { label: '함수', items: summary.funcs, empty: '감지된 사용자정의 함수/프로시저가 없습니다.' },
                crud: { label: 'CRUD', items: summary.crud || [], empty: '감지된 최상위 CRUD 구문이 없습니다.' }
            };
            const curTab = tabData[activeSummaryTab] || tabData.tables;
            const expSet = expandedSummaryItems[activeSummaryTab];
            const foldableItems = curTab.items.filter(it => it.lines.length > 1);
            const allCollapsed = foldableItems.length > 0 && foldableItems.every(it => !expSet.has(it.key));

            const allWarnings = (summary.warnings || []).slice();
            if (res && res.engine === 'fallback' && res.fallbackReason) {
                allWarnings.push('sql-formatter 파싱 오류로 안전 Fallback 적용: ' + res.fallbackReason.split('\n')[0]);
            }
            const warnHtml = allWarnings.length
                ? '<div class="warn-box"><b>확인 필요</b><br/>' + allWarnings.map(escapeHtml).join('<br/>') + '</div>'
                : '';

            const tabsHtml = '<div class="sql-tabs" role="tablist" aria-label="SQL 분석 탭">' +
                ['tables', 'vars', 'funcs', 'crud'].map((k) => {
                    const info = tabData[k];
                    const active = k === activeSummaryTab;
                    return '<button type="button" class="sql-tab-btn' + (active ? ' active' : '') + '" role="tab" aria-selected="' + active + '" data-sum-tab="' + k + '">' +
                        escapeHtml(info.label) + '<span class="sql-tab-count">' + info.items.length + '</span></button>';
                }).join('') + '</div>';

            const toolbarActions = [];
            if ((activeSummaryTab === 'tables' || activeSummaryTab === 'vars' || activeSummaryTab === 'funcs') && curTab.items.length > 0) {
                toolbarActions.push('<button type="button" id="btn-copy-all" title="감지된 모든 ' + escapeHtml(curTab.label) + '명을 쉼표로 구분해 복사">' + SPCommon.iconSvg('ic-copy', 'icon-sm') + '전체 복사</button>');
            }
            if (foldableItems.length > 0) {
                toolbarActions.push('<button type="button" id="btn-sum-toggle-all" title="출현 라인 전체 ' + (allCollapsed ? '펼치기' : '접기') + '">' +
                    SPCommon.iconSvg(allCollapsed ? 'ic-unfold-more' : 'ic-unfold-less', 'icon-sm') +
                    (allCollapsed ? '전체 펼치기' : '전체 접기') + '</button>');
            }
            const toolbarHtml = '<div class="sql-tab-toolbar">' +
                '<span class="sql-tab-toolbar-title">' + escapeHtml(curTab.label) + ' (' + curTab.items.length + '종)</span>' +
                '<div class="sql-tab-toolbar-actions">' + toolbarActions.join('') + '</div></div>';

            const tableListHtml = buildSummaryTabHtml(activeSummaryTab, curTab.items, curTab.empty, activeDictMap);

            // 바인드 치환 UI는 바인드 변수가 존재할 때만 변수 탭 하단에 보조 유지
            const bindParams = summary.bindParams || [];
            const bindHtml = (activeSummaryTab === 'vars' && bindParams.length > 0)
                ? '<div class="field"><span class="field-label">바인드 변수 치환 (' + bindParams.length + '종)</span><div class="bind-panel">' +
                  '<div class="bind-list">' + bindParams.map((p) => {
                      const val = bindValues.get(p.key) || '';
                      return '<div class="bind-row">' +
                          '<span class="bind-name" data-copy="' + escapeHtml(p.name) + '" title="' + escapeHtml(p.name) + ' 복사">' +
                          escapeHtml(p.name) + (p.count > 1 ? '<small>×' + p.count + '</small>' : '') + '</span>' +
                          '<input type="text" class="bind-input" data-bind-key="' + escapeHtml(p.key) + '" value="' + escapeHtml(val) + '" placeholder="' + (p.rawType === '$' ? '원문 치환값' : '값 (숫자/문자/NULL)') + '" />' +
                          '</div>';
                  }).join('') + '</div>' +
                  '<div class="bind-log-row">' +
                  '<input type="text" class="bind-log-input" id="bind-log-input" placeholder="Parameters: D001(String), 100(Integer)" title="MyBatis/Spring 로그 Parameters 줄을 붙여넣어 순서대로 자동 입력" />' +
                  '<button type="button" id="btn-bind-log" title="로그 파라미터 자동 채우기">로그 적용</button>' +
                  '</div>' +
                  '<div class="bind-actions">' +
                  '<button type="button" class="primary" id="btn-bind-copy" title="입력한 바인드 값을 치환한 실행용 SQL 복사">치환 SQL 복사</button>' +
                  '<button type="button" id="btn-bind-clear" title="입력한 바인드 값 비우기">초기화</button>' +
                  '</div></div></div>'
                : '';

            const { sumSec } = ensureInspectorSections();
            sumSec.innerHTML = warnHtml + tabsHtml + toolbarHtml + tableListHtml + bindHtml;

            sumSec.querySelectorAll('[data-sum-tab]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const next = btn.getAttribute('data-sum-tab');
                    if (next && next !== activeSummaryTab) {
                        activeSummaryTab = next;
                        renderInspector(summary, res);
                    }
                });
            });

            const toggleAllBtn = $('btn-sum-toggle-all');
            if (toggleAllBtn) {
                toggleAllBtn.addEventListener('click', () => {
                    if (allCollapsed) {
                        foldableItems.forEach(it => expSet.add(it.key));
                    } else {
                        foldableItems.forEach(it => expSet.delete(it.key));
                    }
                    renderInspector(summary, res);
                });
            }

            sumSec.querySelectorAll('[data-sum-fold]').forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const key = btn.getAttribute('data-sum-fold');
                    if (expSet.has(key)) expSet.delete(key);
                    else expSet.add(key);
                    renderInspector(summary, res);
                });
            });

            const copyAllBtn = $('btn-copy-all');
            if (copyAllBtn) {
                copyAllBtn.addEventListener('click', () => {
                    const allNames = curTab.items.map((it) => it.name).join(', ');
                    if (!allNames) return;
                    copyText(allNames, curTab.label + ' ' + curTab.items.length + '개 전체 복사됨');
                });
            }

            sumSec.querySelectorAll('[data-copy]').forEach((el) => {
                el.addEventListener('click', () => copyText(el.getAttribute('data-copy'), '"' + el.getAttribute('data-copy') + '" 복사됨'));
            });
            sumSec.querySelectorAll('[data-jump]').forEach((el) => {
                el.addEventListener('click', () => outViewer.jumpToLine(Number(el.getAttribute('data-jump'))));
            });
            sumSec.querySelectorAll('[data-bind-key]').forEach((input) => {
                input.addEventListener('input', () => {
                    const k = input.getAttribute('data-bind-key');
                    if (input.value) bindValues.set(k, input.value);
                    else bindValues.delete(k);
                    saveBindMapToSheet(getActiveSheet());
                    scheduleSave();
                });
            });
            const logBtn = $('btn-bind-log');
            if (logBtn) {
                logBtn.addEventListener('click', () => {
                    const logInput = $('bind-log-input');
                    const parsed = parseMyBatisLogParams(logInput ? logInput.value : '');
                    if (!parsed.length) { showToast('파싱할 로그 파라미터가 없습니다.'); return; }
                    const inputs = sumSec.querySelectorAll('[data-bind-key]');
                    let applied = 0;
                    inputs.forEach((inp, idx) => {
                        if (idx < parsed.length) {
                            inp.value = parsed[idx];
                            bindValues.set(inp.getAttribute('data-bind-key'), parsed[idx]);
                            applied++;
                        }
                    });
                    if (logInput) logInput.value = '';
                    saveBindMapToSheet(getActiveSheet());
                    scheduleSave();
                    showToast('로그 파라미터 ' + applied + '개를 자동 입력했습니다.');
                });
            }
            const copyBoundBtn = $('btn-bind-copy');
            if (copyBoundBtn) {
                copyBoundBtn.addEventListener('click', () => {
                    const { text, replacedCount } = buildBoundSql(outViewer.getText(), bindValues);
                    if (!text) { showToast('복사할 SQL이 없습니다.'); return; }
                    copyText(text, replacedCount > 0 ? '바인드 변수 ' + replacedCount + '건 치환 후 복사했습니다.' : '입력된 값이 없어 원본 결과를 복사했습니다.');
                });
            }
            const clearBindBtn = $('btn-bind-clear');
            if (clearBindBtn) {
                clearBindBtn.addEventListener('click', () => {
                    bindValues.clear();
                    saveBindMapToSheet(getActiveSheet());
                    scheduleSave();
                    sumSec.querySelectorAll('[data-bind-key]').forEach((inp) => { inp.value = ''; });
                    showToast('바인드 변수 값을 초기화했습니다.');
                });
            }
        }

        function currentOptions() {
            return {
                mode: state.mode,
                kwCase: state.kwCase,
                indent: state.indent,
                indentStyle: state.indentStyle,
                andOrPos: state.andOrPos,
                keepComments: state.keepComments
            };
        }

        function run() {
            clearTimeout(runTimer);
            const src = inArea.value;
            let res;
            try {
                res = runTransform(src, currentOptions());
            } catch (err) {
                lastCleanSql = '';
                lastCleanTokenized = null;
                lastSummary = null;
                lastRes = null;
                dictLastMatchCount = 0;
                outViewer.setText('');
                renderDictionary();
                $('out-note').textContent = '변환 오류: ' + err.message;
                showToast('변환 중 오류가 발생했습니다: ' + err.message);
                return;
            }
            const outTokenized = res.text && res.text.length <= HL_MAX_CHARS ? tokenize(res.text) : null;
            lastCleanSql = res.text || '';
            lastCleanTokenized = outTokenized;
            if (dictApplied && lastCleanSql) {
                const ann = applyDictAnnotations(lastCleanSql, dictEntries, outTokenized);
                dictLastMatchCount = ann.matchCount;
                outViewer.setText(ann.text, outTokenized, lastCleanSql, ann.offsets);
            } else {
                dictLastMatchCount = 0;
                outViewer.setText(lastCleanSql, outTokenized);
            }
            $('in-count').textContent = countInfo(src);
            $('out-count').textContent = countInfo(res.text);
            $('in-note').textContent = inCtrl.isTooLarge() && state.highlight
                ? '100KB 초과로 입력 구문 강조 자동 일시중지'
                : '자동 변환 · Ctrl+Enter: 즉시 실행';
            $('out-title').textContent = state.mode === 'minify' ? '압축 결과' : '정렬 결과';
            if (!src.trim()) {
                $('out-note').textContent = '대기 중';
            } else if (res.engine === 'fallback') {
                $('out-note').textContent = '파싱 오류 → 안전 Fallback 적용 · 문장 ' + res.statements + '개';
            } else {
                const styleNames = { standard: '표준', tabularLeft: '좌측', tabularRight: '우측' };
                $('out-note').textContent = (state.mode === 'minify'
                    ? '한 줄 압축 완료'
                    : 'Oracle 9i 정렬 완료 (' + (styleNames[state.indentStyle] || '표준') + ')') + ' · 문장 ' + res.statements + '개';
            }
            $('selection-badge').textContent = '문장 ' + res.statements + '개';
            renderDictionary();
            renderInspector(analyzeSqlSummary(res.text, outTokenized), res);
        }

        function scheduleRun() {
            if (!state.auto) { $('in-count').textContent = countInfo(inArea.value); return; }
            clearTimeout(runTimer);
            runTimer = setTimeout(run, 180);
        }

        function scheduleSave() {
            clearTimeout(saveTimer);
            saveTimer = setTimeout(() => saveJson(STORAGE_KEY, serializeState()), 400);
        }

        function saveNow() {
            clearTimeout(saveTimer);
            saveJson(STORAGE_KEY, serializeState());
        }

        function syncButtons() {
            const set = (id, on) => $(id).classList.toggle('active-toggle', !!on);
            set('kw-upper', state.kwCase === 'upper');
            set('kw-lower', state.kwCase === 'lower');
            set('kw-keep', state.kwCase === 'keep');
            set('ind-2', state.indent === '2');
            set('ind-4', state.indent === '4');
            set('ind-tab', state.indent === 'tab');
            set('style-standard', state.indentStyle === 'standard');
            set('style-tabularLeft', state.indentStyle === 'tabularLeft');
            set('style-tabularRight', state.indentStyle === 'tabularRight');
            set('opt-comments', state.keepComments);
        }

        function changeOption(key, value) {
            state[key] = value;
            syncButtons();
            run();
            scheduleSave();
        }

        function loadState() {
            const saved = loadJson(STORAGE_KEY, null);
            if (!saved || typeof saved !== 'object') return;
            if (Array.isArray(saved.sheets) && saved.sheets.length > 0) {
                state.sheets = saved.sheets.map((s, i) => ({
                    id: (s && s.id) ? String(s.id) : makeSheet('시트 ' + (i + 1), '').id,
                    name: (s && String(s.name || '').trim()) ? String(s.name).trim() : ('시트 ' + (i + 1)),
                    input: (s && typeof s.input === 'string') ? s.input : '',
                    binds: (s && s.binds && typeof s.binds === 'object') ? Object.assign({}, s.binds) : {}
                }));
                state.activeSheetId = state.sheets.some((s) => s.id === saved.activeSheetId)
                    ? saved.activeSheetId
                    : state.sheets[0].id;
            } else {
                const legacy = makeSheet('시트 1', typeof saved.input === 'string' ? saved.input : '');
                state.sheets = [legacy];
                state.activeSheetId = legacy.id;
            }
            const cur = getActiveSheet();
            state.input = cur.input;
            syncBindMapFromSheet(cur);
            if (['upper', 'lower', 'keep'].indexOf(saved.kwCase) >= 0) state.kwCase = saved.kwCase;
            if (['2', '4', 'tab'].indexOf(saved.indent) >= 0) state.indent = saved.indent;
            if (['standard', 'tabularLeft', 'tabularRight'].indexOf(saved.indentStyle) >= 0) state.indentStyle = saved.indentStyle;
            if (typeof saved.keepComments === 'boolean') state.keepComments = saved.keepComments;
            state.mode = 'format';
            state.andOrPos = 'before';
            state.highlight = true;
            state.auto = true;
        }

        function copyResult() {
            const txt = outViewer.getText();
            if (!txt) { showToast('복사할 결과가 없습니다.'); return; }
            copyText(txt, '결과를 클립보드에 복사했습니다.');
        }

        function setInput(text) {
            inArea.value = text;
            state.input = text;
            getActiveSheet().input = text;
            inCtrl.render(true);
            run();
            scheduleSave();
        }

        let sheetTabsUI = null;

        function switchSheet(sheetId) {
            if (sheetId === state.activeSheetId) return;
            const prev = getActiveSheet();
            if (prev) {
                prev.input = inArea.value;
                saveBindMapToSheet(prev);
            }
            const next = state.sheets.find((s) => s.id === sheetId);
            if (!next) return;
            state.activeSheetId = next.id;
            state.input = next.input;
            inArea.value = next.input;
            syncBindMapFromSheet(next);
            inCtrl.render(true);
            run();
            if (sheetTabsUI) sheetTabsUI.renderTabs();
            saveNow();
        }

        function addSheet() {
            const prev = getActiveSheet();
            if (prev) {
                prev.input = inArea.value;
                saveBindMapToSheet(prev);
            }
            const name = sheetTabsUI ? sheetTabsUI.getNextSheetName() : ('시트 ' + (state.sheets.length + 1));
            const sh = makeSheet(name, '');
            state.sheets.push(sh);
            state.activeSheetId = sh.id;
            state.input = '';
            inArea.value = '';
            bindValues.clear();
            inCtrl.render(true);
            run();
            if (sheetTabsUI) sheetTabsUI.renderTabs();
            saveNow();
            showToast("'" + sh.name + "' 시트를 추가했습니다.");
        }

        function renameSheet(sheetId, newName) {
            const sh = state.sheets.find((s) => s.id === sheetId);
            if (!sh) return;
            sh.name = newName;
            if (sheetTabsUI) sheetTabsUI.renderTabs();
            saveNow();
        }

        function deleteSheetById(sheetId) {
            if (state.sheets.length <= 1) {
                showToast('최소 1개의 시트가 필요합니다.');
                return;
            }
            const idx = state.sheets.findIndex((s) => s.id === sheetId);
            if (idx < 0) return;
            const wasActive = sheetId === state.activeSheetId;
            const removed = state.sheets.splice(idx, 1)[0];
            if (wasActive) {
                const next = state.sheets[Math.min(idx, state.sheets.length - 1)];
                state.activeSheetId = next.id;
                state.input = next.input;
                inArea.value = next.input;
                syncBindMapFromSheet(next);
                inCtrl.render(true);
                run();
            }
            if (sheetTabsUI) sheetTabsUI.renderTabs();
            saveNow();
            showToast("'" + removed.name + "' 시트가 삭제되었습니다.");
        }

        inArea.addEventListener('input', () => {
            state.input = inArea.value;
            getActiveSheet().input = inArea.value;
            inCtrl.render(false);
            scheduleRun();
            scheduleSave();
        });
        inArea.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); run(); }
        });

        $('kw-upper').addEventListener('click', () => changeOption('kwCase', 'upper'));
        $('kw-lower').addEventListener('click', () => changeOption('kwCase', 'lower'));
        $('kw-keep').addEventListener('click', () => changeOption('kwCase', 'keep'));
        $('ind-2').addEventListener('click', () => changeOption('indent', '2'));
        $('ind-4').addEventListener('click', () => changeOption('indent', '4'));
        $('ind-tab').addEventListener('click', () => changeOption('indent', 'tab'));
        $('style-standard').addEventListener('click', () => changeOption('indentStyle', 'standard'));
        $('style-tabularLeft').addEventListener('click', () => changeOption('indentStyle', 'tabularLeft'));
        $('style-tabularRight').addEventListener('click', () => changeOption('indentStyle', 'tabularRight'));
        $('opt-comments').addEventListener('click', () => changeOption('keepComments', !state.keepComments));

        $('btn-sample').addEventListener('click', () => { setInput(SAMPLE_SQL); showToast('Oracle 9i + MyBatis 예제를 불러왔습니다.'); });
        $('btn-clear').addEventListener('click', () => { setInput(''); showToast('입력을 지웠습니다.'); });
        bindFileOpen({
            onLoad: (content, file) => { setInput(content); showToast(file.name + ' 파일을 불러왔습니다.'); }
        });
        $('btn-copy2').addEventListener('click', copyResult);
        $('btn-download').addEventListener('click', () => {
            const txt = outViewer.getText();
            if (!txt) { showToast('저장할 결과가 없습니다.'); return; }
            downloadText((state.mode === 'minify' ? 'minified_' : 'formatted_') + new Date().toISOString().slice(0, 10) + '.sql', txt + '\n');
            showToast('.sql 파일로 저장했습니다.');
        });

        initTheme({ storageKey: THEME_KEY });
        bindInspectorToggle();
        bindConfirmReset({
            onConfirm: () => {
                Object.assign(state, {
                    mode: 'format', kwCase: 'upper', indent: '4', indentStyle: 'standard',
                    andOrPos: 'before', keepComments: true, highlight: true, auto: true
                });
                bindValues.clear();
                saveBindMapToSheet(getActiveSheet());
                syncButtons();
                setInput('');
                showToast('옵션과 현재 시트 입력을 초기화했습니다.');
            }
        });

        sheetTabsUI = SPCommon.createSheetTabsUI({
            getSheets: () => state.sheets,
            getActiveId: () => state.activeSheetId,
            deleteSubText: '삭제한 시트의 SQL 내용은 복원할 수 없습니다.',
            getItemSummary: (sh) => {
                const len = (sh && sh.input ? sh.input.trim().length : 0);
                return { total: len > 0 ? 1 : 0, detail: len > 0 ? (len.toLocaleString() + '자') : '' };
            },
            onAdd: addSheet,
            onSwitch: switchSheet,
            onRename: renameSheet,
            onDelete: deleteSheetById
        });

        // 초기화
        (function init() {
            loadState();
            loadDict();
            inArea.value = state.input;
            syncButtons();
            inCtrl.render(true);
            run();
            if (sheetTabsUI) sheetTabsUI.renderTabs();
        })();
