/* =========================================================
 * Singlepage Workspace Common Utilities (common/common.js)
 * - Offline file:// compatible (classic script -> window.SPCommon)
 * - Auto-synced SVG Sprite from common/common.svg (Apache-2.0)
 * ========================================================= */
(function (global) {
    'use strict';

    /*__COMMON_SVG_START__*/
    const SVG_SPRITE = "<svg xmlns=\"http://www.w3.org/2000/svg\" style=\"display:none\" aria-hidden=\"true\"><symbol id=\"ic-add\" viewBox=\"0 0 24 24\"><path d=\"M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z\"/></symbol><symbol id=\"ic-add-child\" viewBox=\"0 0 24 24\"><path d=\"M19 15l-6 6-1.42-1.42L15.17 16H4V4h2v10h9.17l-3.59-3.58L13 9l6 6z\"/></symbol><symbol id=\"ic-align-bottom\" viewBox=\"0 0 24 24\"><path d=\"M22 22H2v-2h20v2zM10 2H7v16h3V2zm7 6h-3v10h3V8z\"/></symbol><symbol id=\"ic-align-center-h\" viewBox=\"0 0 24 24\"><path d=\"M11 2h2v5h8v3h-8v4h5v3h-5v5h-2v-5H6v-3h5v-4H3V7h8V2z\"/></symbol><symbol id=\"ic-align-left\" viewBox=\"0 0 24 24\"><path d=\"M4 22H2V2h2v20zM22 7H6v3h16V7zm-6 7H6v3h10v-3z\"/></symbol><symbol id=\"ic-align-middle-v\" viewBox=\"0 0 24 24\"><path d=\"M22 11h-5V6h-3v5h-4V3H7v8H2v2h5v8h3v-8h4v5h3v-5h5v-2z\"/></symbol><symbol id=\"ic-align-right\" viewBox=\"0 0 24 24\"><path d=\"M20 2h2v20h-2V2zM2 10h16V7H2v3zm6 7h10v-3H8v3z\"/></symbol><symbol id=\"ic-align-top\" viewBox=\"0 0 24 24\"><path d=\"M22 2v2H2V2h20zM7 22h3V6H7v16zm7-6h3V6h-3v10z\"/></symbol><symbol id=\"ic-arrow-back\" viewBox=\"0 0 24 24\"><path d=\"M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z\"/></symbol><symbol id=\"ic-arrow-down\" viewBox=\"0 0 24 24\"><path d=\"M20 12l-1.41-1.41L13 16.17V4h-2v12.17l-5.58-5.59L4 12l8 8 8-8z\"/></symbol><symbol id=\"ic-arrow-forward\" viewBox=\"0 0 24 24\"><path d=\"m12 4-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z\"/></symbol><symbol id=\"ic-arrow-up\" viewBox=\"0 0 24 24\"><path d=\"M4 12l1.41 1.41L11 7.83V20h2V7.83l5.58 5.59L20 12l-8-8-8 8z\"/></symbol><symbol id=\"ic-auto-layout\" viewBox=\"0 0 24 24\"><path d=\"M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z\"/></symbol><symbol id=\"ic-badge\" viewBox=\"0 0 24 24\"><path d=\"M20 7h-5V4c0-1.1-.9-2-2-2h-2c-1.1 0-2 .9-2 2v3H4c-1.1 0-2 .9-2 2v11c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2zM9 12c.83 0 1.5.67 1.5 1.5S9.83 15 9 15s-1.5-.67-1.5-1.5S8.17 12 9 12zm3 6H6v-.75c0-1 2-1.5 3-1.5s3 .5 3 1.5V18zm1-9h-2V4h2v5zm5 7.5h-4V15h4v1.5zm0-3h-4V12h4v1.5z\"/></symbol><symbol id=\"ic-check-circle\" viewBox=\"0 0 24 24\"><path d=\"M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z\"/></symbol><symbol id=\"ic-close\" viewBox=\"0 0 24 24\"><path d=\"M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z\"/></symbol><symbol id=\"ic-code\" viewBox=\"0 0 24 24\"><path d=\"M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z\"/></symbol><symbol id=\"ic-collapse-all\" viewBox=\"0 0 24 24\"><path d=\"M8 19h3v3h2v-3h3l-4-4-4 4zm8-15h-3V1h-2v3H8l4 4 4-4zM4 9v2h16V9H4zm0 4h16v2H4v-2z\"/></symbol><symbol id=\"ic-comment\" viewBox=\"0 0 24 24\"><path d=\"M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18zM18 14H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z\"/></symbol><symbol id=\"ic-compare\" viewBox=\"0 0 24 24\"><path d=\"M9.01 14H2v2h7.01v3L13 15l-3.99-4v3zm5.98-1v-3H22V8h-7.01V5L11 9l3.99 4z\"/></symbol><symbol id=\"ic-compress\" viewBox=\"0 0 24 24\"><path d=\"M7.41 18.59L8.83 20 12 16.83 15.17 20l1.41-1.41L12 14l-4.59 4.59zm9.18-13.18L15.17 4 12 7.17 8.83 4 7.41 5.41 12 10l4.59-4.59z\"/></symbol><symbol id=\"ic-copy\" viewBox=\"0 0 24 24\"><path d=\"M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z\"/></symbol><symbol id=\"ic-dark-mode\" viewBox=\"0 0 24 24\"><path d=\"M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z\"/></symbol><symbol id=\"ic-data-object\" viewBox=\"0 0 24 24\"><path d=\"M4 7v2c0 .55-.45 1-1 1H2v4h1c.55 0 1 .45 1 1v2c0 1.65 1.35 3 3 3h3v-2H7c-.55 0-1-.45-1-1v-2c0-1.3-.84-2.42-2-2.83v-.34C5.16 11.42 6 10.3 6 9V7c0-.55.45-1 1-1h3V4H7C5.35 4 4 5.35 4 7zm17 3c-.55 0-1-.45-1-1V7c0-1.65-1.35-3-3-3h-3v2h3c.55 0 1 .45 1 1v2c0 1.3.84 2.42 2 2.83v.34c-1.16.41-2 1.53-2 2.83v2c0 .55-.45 1-1 1h-3v2h3c1.65 0 3-1.35 3-3v-2c0-.55.45-1 1-1h1v-4h-1z\"/></symbol><symbol id=\"ic-database\" viewBox=\"0 0 24 24\"><path d=\"M2 20h20v-4H2v4zm2-3h2v2H4v-2zM2 4v4h20V4H2zm4 3H4V5h2v2zm-4 7h20v-4H2v4zm2-3h2v2H4v-2z\"/></symbol><symbol id=\"ic-delete\" viewBox=\"0 0 24 24\"><path d=\"M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z\"/></symbol><symbol id=\"ic-description\" viewBox=\"0 0 24 24\"><path d=\"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z\"/></symbol><symbol id=\"ic-dist-h\" viewBox=\"0 0 24 24\"><path d=\"M4 22H2V2h2v20zM22 2h-2v20h2V2zm-8.5 5h-3v10h3V7z\"/></symbol><symbol id=\"ic-dist-v\" viewBox=\"0 0 24 24\"><path d=\"M22 2v2H2V2h20zM7 10.5v3h10v-3H7zM2 20v2h20v-2H2z\"/></symbol><symbol id=\"ic-download\" viewBox=\"0 0 24 24\"><path d=\"M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z\"/></symbol><symbol id=\"ic-edit\" viewBox=\"0 0 24 24\"><path d=\"M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z\"/></symbol><symbol id=\"ic-expand-all\" viewBox=\"0 0 24 24\"><path d=\"M12 5.83 15.17 9l1.41-1.41L12 3 7.41 7.59 8.83 9 12 5.83zm0 12.34L8.83 15l-1.41 1.41L12 21l4.59-4.59L15.17 15 12 18.17z\"/></symbol><symbol id=\"ic-filter-list\" viewBox=\"0 0 24 24\"><path d=\"M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z\"/></symbol><symbol id=\"ic-fit-screen\" viewBox=\"0 0 24 24\"><path d=\"M17 4h3c1.1 0 2 .9 2 2v2h-2V6h-3V4zM4 8V6h3V4H4c-1.1 0-2 .9-2 2v2h2zm16 8v2h-3v2h3c1.1 0 2-.9 2-2v-2h-2zM7 18H4v-2H2v2c0 1.1.9 2 2 2h3v-2zM18 8H6v8h12V8z\"/></symbol><symbol id=\"ic-folder-open\" viewBox=\"0 0 24 24\"><path d=\"M20 6h-8l-2-2H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 12H4V8h16v10z\"/></symbol><symbol id=\"ic-format-align\" viewBox=\"0 0 24 24\"><path d=\"M15 15H3v2h12v-2zm0-8H3v2h12V7zM3 13h18v-2H3v2zm0 8h18v-2H3v2zM3 3v2h18V3H3z\"/></symbol><symbol id=\"ic-format-bold\" viewBox=\"0 0 24 24\"><path d=\"M15.6 10.79c.97-.67 1.65-1.77 1.65-2.79 0-2.26-1.75-4-4-4H7v14h7.04c2.09 0 3.71-1.7 3.71-3.79 0-1.52-.86-2.82-2.15-3.42zM10 6.5h3c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-3v-3zm3.5 9H10v-3h3.5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5z\"/></symbol><symbol id=\"ic-format-size\" viewBox=\"0 0 24 24\"><path d=\"M9 4v3h5v12h3V7h5V4H9zm-6 8h3v7h3v-7h3V9H3v3z\"/></symbol><symbol id=\"ic-grid-on\" viewBox=\"0 0 24 24\"><path d=\"M20 2H4c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM8 20H4v-4h4v4zm0-6H4v-4h4v4zm0-6H4V4h4v4zm6 12h-4v-4h4v4zm0-6h-4v-4h4v4zm0-6h-4V4h4v4zm6 12h-4v-4h4v4zm0-6h-4v-4h4v4zm0-6h-4V4h4v4z\"/></symbol><symbol id=\"ic-image\" viewBox=\"0 0 24 24\"><path d=\"M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z\"/></symbol><symbol id=\"ic-layout-both\" viewBox=\"0 0 24 24\"><path d=\"M9 9h6v6H9V9zM2 4h5v4H2V4zm0 12h5v4H2v-4zm15-12h5v4h-5V4zm0 12h5v4h-5v-4zM7 6h1.5v5H9v2h-.5v5H7v-1.5h.5V7.5H7V6zm10 0v1.5h-.5v9h.5V18h-1.5v-5H15v-2h.5V6H17z\"/></symbol><symbol id=\"ic-layout-left\" viewBox=\"0 0 24 24\"><path d=\"M2 11V3h7v3h6V3h7v8h-7V8h-2v10H9v3H2v-8h7v3h2V8H9v3H2z\"/></symbol><symbol id=\"ic-layout-right\" viewBox=\"0 0 24 24\"><path d=\"M22 11V3h-7v3H9V3H2v8h7V8h2v10h4v3h7v-8h-7v3h-2V8h2v3h7z\"/></symbol><symbol id=\"ic-light-mode\" viewBox=\"0 0 24 24\"><path d=\"M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0a.996.996 0 0 0 0-1.41l-1.06-1.06zm1.06-10.96a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z\"/></symbol><symbol id=\"ic-lightbulb\" viewBox=\"0 0 24 24\"><path d=\"M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z\"/></symbol><symbol id=\"ic-link\" viewBox=\"0 0 24 24\"><path d=\"M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z\"/></symbol><symbol id=\"ic-maximize\" viewBox=\"0 0 24 24\"><path d=\"M21 11V3h-8l3.29 3.29-10 10L3 13v8h8l-3.29-3.29 10-10z\"/></symbol><symbol id=\"ic-menu-book\" viewBox=\"0 0 24 24\"><path d=\"M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z\"/></symbol><symbol id=\"ic-node-decision\" viewBox=\"0 0 24 24\"><polygon points=\"12,3 21,12 12,21 3,12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linejoin=\"round\"/></symbol><symbol id=\"ic-node-io\" viewBox=\"0 0 24 24\"><polygon points=\"6,5 21,5 18,19 3,19\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linejoin=\"round\"/></symbol><symbol id=\"ic-node-process\" viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\"/></symbol><symbol id=\"ic-node-start-end\" viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"6\" width=\"18\" height=\"12\" rx=\"6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\"/></symbol><symbol id=\"ic-node-subroutine\" viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"1.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\"/><line x1=\"7\" y1=\"5\" x2=\"7\" y2=\"19\" stroke=\"currentColor\" stroke-width=\"2\"/><line x1=\"17\" y1=\"5\" x2=\"17\" y2=\"19\" stroke=\"currentColor\" stroke-width=\"2\"/></symbol><symbol id=\"ic-node-zone\" viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-dasharray=\"3.5 2.5\"/></symbol><symbol id=\"ic-note\" viewBox=\"0 0 24 24\"><path d=\"M19 5v9h-5v5H5V5h14m0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h10l6-6V5c0-1.1-.9-2-2-2zm-7 11H7v-2h5v2zm5-4H7V8h10v2z\"/></symbol><symbol id=\"ic-open-in-new\" viewBox=\"0 0 24 24\"><path d=\"M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z\"/></symbol><symbol id=\"ic-palette\" viewBox=\"0 0 24 24\"><path d=\"M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z\"/></symbol><symbol id=\"ic-pan-tool\" viewBox=\"0 0 24 24\"><path d=\"M23 5.5V20c0 2.2-1.8 4-4 4h-7.3c-1.08 0-2.1-.43-2.85-1.19L1 14.83s1.26-1.23 1.3-1.25c.22-.19.49-.29.79-.29.22 0 .42.06.6.16.04.01 4.31 2.46 4.31 2.46V4c0-.83.67-1.5 1.5-1.5S11 3.17 11 4v7h1V1.5c0-.83.67-1.5 1.5-1.5S15 .67 15 1.5V11h1V2.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5V11h1V5.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5z\"/></symbol><symbol id=\"ic-panel\" viewBox=\"0 0 24 24\"><path d=\"M16 20H2V4h14v16zm2-12h4V4h-4v4zm0 12h4v-4h-4v4zm0-6h4v-4h-4v4z\"/></symbol><symbol id=\"ic-panel-left\" viewBox=\"0 0 24 24\"><path d=\"M22 4H2v16h20V4zM8 18H4V6h4v12zm12 0H10V6h10v12z\"/></symbol><symbol id=\"ic-panel-right\" viewBox=\"0 0 24 24\"><path d=\"M16 20H2V4h14v16zm2-12h4V4h-4v4zm0 12h4v-4h-4v4zm0-6h4v-4h-4v4z\"/></symbol><symbol id=\"ic-play\" viewBox=\"0 0 24 24\"><path d=\"M8 5v14l11-7z\"/></symbol><symbol id=\"ic-redo\" viewBox=\"0 0 24 24\"><path d=\"M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6z\"/></symbol><symbol id=\"ic-restart\" viewBox=\"0 0 24 24\"><path d=\"M12 5V2L8 6l4 4V7c3.31 0 6 2.69 6 6 0 2.97-2.17 5.43-5 5.91v2.02c3.95-.49 7-3.85 7-7.93 0-4.42-3.58-8-8-8zm-6 8c0-1.65.67-3.15 1.76-4.24L6.34 7.34A7.901 7.901 0 0 0 4 13c0 4.08 3.05 7.44 7 7.93v-2.02c-2.83-.48-5-2.94-5-5.91z\"/></symbol><symbol id=\"ic-restore\" viewBox=\"0 0 24 24\"><path d=\"M22 3.41 16.71 8.7 20 12h-8V4l3.29 3.29L20.59 2 22 3.41zM3.41 22l5.29-5.29L12 20v-8H4l3.29 3.29L2 20.59 3.41 22z\"/></symbol><symbol id=\"ic-route-curve\" viewBox=\"0 0 24 24\"><path d=\"M23 8c0 1.1-.9 2-2 2-.18 0-.35-.02-.51-.07l-3.56 3.55c.05.16.07.34.07.52 0 1.1-.9 2-2 2s-2-.9-2-2c0-.18.02-.36.07-.52l-2.55-2.55c-.16.05-.34.07-.52.07s-.36-.02-.52-.07l-4.55 4.56c.05.16.07.33.07.51 0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2c.18 0 .35.02.51.07l4.56-4.55C8.02 9.36 8 9.18 8 9c0-1.1.9-2 2-2s2 .9 2 2c0 .18-.02.36-.07.52l2.55 2.55c.16-.05.34-.07.52-.07s.36.02.52.07l3.55-3.56C19.02 8.35 19 8.18 19 8c0-1.1.9-2 2-2s2 .9 2 2z\"/></symbol><symbol id=\"ic-route-ortho\" viewBox=\"0 0 24 24\"><path d=\"M15 16v1.26l-6-3v-3.17L11.7 8H16V2h-6v4.9L7.3 10H3v6h5l7 3.5V22h6v-6h-6z\"/></symbol><symbol id=\"ic-save\" viewBox=\"0 0 24 24\"><path d=\"M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z\"/></symbol><symbol id=\"ic-search\" viewBox=\"0 0 24 24\"><path d=\"M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z\"/></symbol><symbol id=\"ic-sort\" viewBox=\"0 0 24 24\"><path d=\"M3 18h6v-2H3v2zM3 6v2h18V6H3zm0 7h12v-2H3v2z\"/></symbol><symbol id=\"ic-space-bar\" viewBox=\"0 0 24 24\"><path d=\"M18 9v4H6V9H4v6h16V9z\"/></symbol><symbol id=\"ic-split\" viewBox=\"0 0 24 24\"><path d=\"M10 18h5V5h-5v13zm-6 0h5V5H4v13zM16 5v13h5V5h-5z\"/></symbol><symbol id=\"ic-swap\" viewBox=\"0 0 24 24\"><path d=\"M6.99 11L3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z\"/></symbol><symbol id=\"ic-sync\" viewBox=\"0 0 24 24\"><path d=\"M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0 0 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74A7.93 7.93 0 0 0 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z\"/></symbol><symbol id=\"ic-text-fields\" viewBox=\"0 0 24 24\"><path d=\"M2.5 4v3h5v12h3V7h5V4h-13zm19 5h-9v3h3v7h3v-7h3V9z\"/></symbol><symbol id=\"ic-undo\" viewBox=\"0 0 24 24\"><path d=\"M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z\"/></symbol><symbol id=\"ic-unfold\" viewBox=\"0 0 24 24\"><path d=\"M7.41 18.59 8.83 20 12 16.83 15.17 20l1.41-1.41L12 14l-4.59 4.59zm9.18-13.18L15.17 4 12 7.17 8.83 4 7.41 5.41 12 10l4.59-4.59z\"/></symbol><symbol id=\"ic-unfold-less\" viewBox=\"0 0 24 24\"><path d=\"M7.41 18.59L8.83 20 12 16.83 15.17 20l1.41-1.41L12 14l-4.59 4.59zm9.18-13.18L15.17 4 12 7.17 8.83 4 7.41 5.41 12 10l4.59-4.59z\"/></symbol><symbol id=\"ic-unfold-more\" viewBox=\"0 0 24 24\"><path d=\"M12 5.83L15.17 9l1.41-1.41L12 3 7.41 7.59 8.83 9 12 5.83zm0 12.34l-3.17-3.17-1.41 1.41L12 21l4.59-4.59L15.17 15 12 18.17z\"/></symbol><symbol id=\"ic-unified\" viewBox=\"0 0 24 24\"><path d=\"M20 13H4c-.55 0-1 .45-1 1v6c0 .55.45 1 1 1h16c.55 0 1-.45 1-1v-6c0-.55-.45-1-1-1zm0-10H4c-.55 0-1 .45-1 1v6c0 .55.45 1 1 1h16c.55 0 1-.45 1-1V4c0-.55-.45-1-1-1z\"/></symbol><symbol id=\"ic-upload-file\" viewBox=\"0 0 24 24\"><path d=\"M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z\"/></symbol><symbol id=\"ic-visibility\" viewBox=\"0 0 24 24\"><path d=\"M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z\"/></symbol><symbol id=\"ic-visibility-off\" viewBox=\"0 0 24 24\"><path d=\"M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z\"/></symbol><symbol id=\"ic-wrap-text\" viewBox=\"0 0 24 24\"><path d=\"M4 19h6v-2H4v2zM20 5H4v2h16V5zm-3 6H4v2h13.25c1.1 0 2 .9 2 2s-.9 2-2 2H15v-2l-3 3 3 3v-2h2c2.21 0 4-1.79 4-4s-1.79-4-4-4z\"/></symbol><symbol id=\"ic-zoom-in\" viewBox=\"0 0 24 24\"><path d=\"M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14zm.5-7H9v2H7v1h2v2h1v-2h2V9h-2V7z\"/></symbol><symbol id=\"ic-zoom-out\" viewBox=\"0 0 24 24\"><path d=\"M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14zM7 9h5v1H7z\"/></symbol></svg>";
    /*__COMMON_SVG_END__*/

    let toastTimer = null;

    function $(id) {
        return document.getElementById(id);
    }

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function escapeXml(str) {
        return escapeHtml(str).replace(/'/g, '&apos;');
    }

    function sanitizeFilename(title, fallback) {
        const fb = fallback || 'export';
        const clean = String(title || fb)
            .trim()
            .replace(/[\\/:*?"<>|]/g, '_')
            .replace(/\s+/g, '_')
            .slice(0, 48);
        return clean || fb;
    }

    function parseDelimited(text, delimiter) {
        let s = String(text == null ? '' : text);
        if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
        if (!s) return [];
        const delim = delimiter || '\t';
        const rows = [];
        let row = [];
        let cell = '';
        let inQuotes = false;
        for (let i = 0; i < s.length; i++) {
            const ch = s[i];
            if (inQuotes) {
                if (ch === '"') {
                    if (s[i + 1] === '"') { cell += '"'; i++; }
                    else inQuotes = false;
                } else {
                    cell += ch;
                }
            } else if (ch === '"' && cell.length === 0) {
                inQuotes = true;
            } else if (ch === delim) {
                row.push(cell);
                cell = '';
            } else if (ch === '\r' || ch === '\n') {
                if (ch === '\r' && s[i + 1] === '\n') i++;
                row.push(cell);
                rows.push(row);
                row = [];
                cell = '';
            } else {
                cell += ch;
            }
        }
        if (cell.length > 0 || row.length > 0) {
            row.push(cell);
            rows.push(row);
        }
        return rows;
    }

    function parseTsv(text) {
        return parseDelimited(text, '\t');
    }

    function parseCsv(text) {
        return parseDelimited(text, ',');
    }

    function iconSvg(id, extraClass) {
        const cls = extraClass ? 'icon ' + extraClass : 'icon';
        return '<svg class="' + cls + '" aria-hidden="true"><use href="#' + id + '"/></svg>';
    }

    function injectIcons() {
        if (!SVG_SPRITE || !document || !document.body) return false;
        if (document.getElementById('sp-common-svg-sprite')) return true;
        const wrap = document.createElement('div');
        wrap.id = 'sp-common-svg-sprite';
        wrap.style.display = 'none';
        wrap.setAttribute('aria-hidden', 'true');
        wrap.innerHTML = SVG_SPRITE;
        document.body.insertBefore(wrap, document.body.firstChild);
        return true;
    }

    function showToast(msg, duration, toastEl) {
        const el = toastEl || $('toast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), duration || 2200);
    }

    function copyText(text, okMsg, failMsg) {
        const notifyOk = () => {
            if (typeof okMsg === 'function') okMsg();
            else showToast(okMsg || '클립보드에 복사했습니다.');
        };
        const notifyFail = () => {
            if (typeof failMsg === 'function') failMsg();
            else showToast(failMsg || '복사에 실패했습니다.');
        };
        const fallback = () => {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try {
                document.execCommand('copy');
                notifyOk();
            } catch (e) {
                notifyFail();
            }
            document.body.removeChild(ta);
        };
        if (navigator.clipboard && global.isSecureContext) {
            navigator.clipboard.writeText(text).then(notifyOk).catch(fallback);
        } else {
            fallback();
        }
    }

    function downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function downloadText(filename, content, mime) {
        downloadBlob(new Blob([content], { type: mime || 'text/plain;charset=utf-8' }), filename);
    }

    function exportSvgToPng(svgStr, width, height, filename, opts) {
        const cfg = opts || {};
        const dpr = cfg.dpr || 2;
        const img = new Image();
        const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            const c = canvas.getContext('2d');
            if (cfg.background) {
                c.fillStyle = cfg.background;
                c.fillRect(0, 0, canvas.width, canvas.height);
            }
            c.scale(dpr, dpr);
            c.drawImage(img, 0, 0);
            URL.revokeObjectURL(url);
            canvas.toBlob((pngBlob) => {
                if (pngBlob) {
                    downloadBlob(pngBlob, filename);
                    if (typeof cfg.onSuccess === 'function') cfg.onSuccess(filename);
                } else if (typeof cfg.onError === 'function') {
                    cfg.onError();
                }
            }, 'image/png');
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            if (typeof cfg.onError === 'function') cfg.onError();
            else showToast('PNG 변환 중 오류가 발생했습니다.');
        };
        img.src = url;
    }

    function loadJson(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback !== undefined ? fallback : null;
            return JSON.parse(raw);
        } catch (e) {
            return fallback !== undefined ? fallback : null;
        }
    }

    function saveJson(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (e) {
            return false;
        }
    }

    // 10x3 색상 팔레트 프리셋 (밝은 원색 400 / 표준 원색 600 / 진한 톤 800)
    const PRESET_COLORS = [
        '#94a3b8', '#f87171', '#fb923c', '#fbbf24', '#34d399', '#2dd4bf', '#38bdf8', '#60a5fa', '#818cf8', '#c084fc',
        '#475569', '#dc2626', '#ea580c', '#d97706', '#16a34a', '#0d9488', '#0284c7', '#2563eb', '#4f46e5', '#9333ea',
        '#1e293b', '#991b1b', '#9a3412', '#92400e', '#166534', '#115e59', '#075985', '#1e40af', '#3730a3', '#6b21a8'
    ];

    function parseHexRgb(hex) {
        let c = String(hex || '').replace('#', '').trim();
        if (c.length === 3) c = c.split('').map((ch) => ch + ch).join('');
        if (!/^[0-9a-f]{6}$/i.test(c)) return null;
        return {
            r: parseInt(c.slice(0, 2), 16),
            g: parseInt(c.slice(2, 4), 16),
            b: parseInt(c.slice(4, 6), 16)
        };
    }

    function getContrastText(hex, threshold, darkText) {
        const rgb = parseHexRgb(hex);
        const th = threshold != null ? threshold : 145;
        const dark = darkText || '#1e293b';
        if (!rgb) return dark;
        const yiq = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
        return yiq >= th ? dark : '#ffffff';
    }

    function derivePastelBg(hex, whiteMix, fallback) {
        const rgb = parseHexRgb(hex);
        if (!rgb) return fallback || '#eff6ff';
        const mixVal = whiteMix != null ? whiteMix : 0.84;
        const mix = (ch) => Math.round(ch * (1 - mixVal) + 255 * mixVal);
        const toHex = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
        return '#' + toHex(mix(rgb.r)) + toHex(mix(rgb.g)) + toHex(mix(rgb.b));
    }

    function deriveDarkTintBg(hex, mixRatio, fallback) {
        const rgb = parseHexRgb(hex);
        if (!rgb) return fallback || '#1e293b';
        const ratio = mixRatio != null ? mixRatio : 0.24;
        const mix = (base, ch) => Math.round(base * (1 - ratio) + ch * ratio);
        const toHex = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
        return '#' + toHex(mix(30, rgb.r)) + toHex(mix(41, rgb.g)) + toHex(mix(59, rgb.b));
    }

    function hexToRgba(hex, alpha, fallback) {
        const rgb = parseHexRgb(hex);
        const a = alpha != null ? alpha : 1;
        if (!rgb) return fallback || ('rgba(239, 246, 255, ' + a + ')');
        return 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', ' + a + ')';
    }

    function getReadableStrokeColor(hex, isDark, opts) {
        const cfg = opts || {};
        const def = cfg.defaultColor || '#334155';
        const val = hex || def;
        if (!isDark || typeof val !== 'string' || !val.startsWith('#')) return val;
        const rgb = parseHexRgb(val);
        if (!rgb) return val;
        const yiq = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
        return yiq < (cfg.threshold != null ? cfg.threshold : 95) ? (cfg.darkFallback || '#94a3b8') : val;
    }

    function measureTextUnits(str, opts) {
        const cfg = opts || {};
        const cjk = cfg.cjk != null ? cfg.cjk : 1.72;
        const upper = cfg.upper != null ? cfg.upper : 1.15;
        const other = cfg.other != null ? cfg.other : 0.95;
        let units = 0;
        for (const ch of String(str || '')) {
            const code = ch.codePointAt(0);
            if (code > 0x2E80) units += cjk;
            else if (upper !== other && code >= 0x41 && code <= 0x5A) units += upper;
            else units += other;
        }
        return units;
    }

    function wrapTextByUnits(rawText, maxUnits, maxLines, opts) {
        const cfg = opts || {};
        const paragraphs = String(rawText || '').split('\n');
        const lines = [];
        for (const para of paragraphs) {
            if (para === '') {
                lines.push('');
                continue;
            }
            let curLine = '';
            let curUnits = 0;
            for (const ch of para) {
                const u = measureTextUnits(ch, cfg);
                if (curUnits + u > maxUnits && curLine.length > 0) {
                    lines.push(curLine);
                    curLine = ch;
                    curUnits = u;
                } else {
                    curLine += ch;
                    curUnits += u;
                }
            }
            if (curLine) lines.push(curLine);
        }
        if (maxLines && lines.length > maxLines) {
            const trimmed = lines.slice(0, maxLines);
            trimmed[maxLines - 1] = trimmed[maxLines - 1].slice(0, -1) + '…';
            return trimmed;
        }
        return lines.length ? lines : (cfg.emptyLine ? [''] : []);
    }

    function computeCollisionOffset(movingItems, existingItems, opts) {
        const cfg = opts || {};
        const threshold = cfg.threshold != null ? cfg.threshold : 12;
        const stepSize = cfg.step != null ? cfg.step : 32;
        const maxSteps = cfg.maxSteps != null ? cfg.maxSteps : 40;
        const moving = Array.isArray(movingItems) ? movingItems : [];
        const existing = Array.isArray(existingItems) ? existingItems : [];
        if (!moving.length || !existing.length) return 0;
        let offset = 0;
        for (let i = 0; i < maxSteps; i++) {
            const collides = moving.some((m) => {
                const mx = (Number(m.x) || 0) + offset;
                const my = (Number(m.y) || 0) + offset;
                return existing.some((ex) =>
                    Math.abs(mx - (Number(ex.x) || 0)) <= threshold &&
                    Math.abs(my - (Number(ex.y) || 0)) <= threshold
                );
            });
            if (!collides) break;
            offset += stepSize;
        }
        return offset;
    }

    function createHistoryManager(opts) {
        const cfg = opts || {};
        const max = cfg.max != null ? cfg.max : 40;
        const btnUndo = typeof cfg.btnUndo === 'string' ? $(cfg.btnUndo) : (cfg.btnUndo || $('btn-undo'));
        const btnRedo = typeof cfg.btnRedo === 'string' ? $(cfg.btnRedo) : (cfg.btnRedo || $('btn-redo'));
        let undoStack = [];
        let redoStack = [];

        function updateButtons() {
            if (btnUndo) btnUndo.disabled = undoStack.length === 0;
            if (btnRedo) btnRedo.disabled = redoStack.length === 0;
            if (typeof cfg.onUpdate === 'function') cfg.onUpdate({ undoCount: undoStack.length, redoCount: redoStack.length });
        }

        function push() {
            if (typeof cfg.serialize !== 'function') return;
            const snap = cfg.serialize();
            undoStack.push(typeof snap === 'string' ? snap : JSON.stringify(snap));
            if (undoStack.length > max) undoStack.shift();
            redoStack = [];
            updateButtons();
        }

        function undo() {
            if (undoStack.length === 0 || typeof cfg.serialize !== 'function' || typeof cfg.restore !== 'function') return false;
            const cur = cfg.serialize();
            redoStack.push(typeof cur === 'string' ? cur : JSON.stringify(cur));
            cfg.restore(undoStack.pop(), 'undo');
            updateButtons();
            if (cfg.undoMsg) showToast(cfg.undoMsg);
            return true;
        }

        function redo() {
            if (redoStack.length === 0 || typeof cfg.serialize !== 'function' || typeof cfg.restore !== 'function') return false;
            const cur = cfg.serialize();
            undoStack.push(typeof cur === 'string' ? cur : JSON.stringify(cur));
            cfg.restore(redoStack.pop(), 'redo');
            updateButtons();
            if (cfg.redoMsg) showToast(cfg.redoMsg);
            return true;
        }

        function clear() {
            undoStack = [];
            redoStack = [];
            updateButtons();
        }

        return {
            push,
            undo,
            redo,
            clear,
            updateButtons,
            canUndo: () => undoStack.length > 0,
            canRedo: () => redoStack.length > 0
        };
    }

    function createViewportController(opts) {
        const cfg = opts || {};
        const viewport = typeof cfg.viewport === 'string' ? $(cfg.viewport) : (cfg.viewport || $('viewport'));
        const world = typeof cfg.world === 'string' ? $(cfg.world) : (cfg.world || $('world'));
        const zoomDisplay = typeof cfg.zoomDisplay === 'string' ? $(cfg.zoomDisplay) : (cfg.zoomDisplay || $('zoom-display'));
        const minScale = cfg.minScale != null ? cfg.minScale : 0.25;
        const maxScale = cfg.maxScale != null ? cfg.maxScale : 2.5;
        const wheelIn = cfg.wheelFactorIn != null ? cfg.wheelFactorIn : 1.1;
        const wheelOut = cfg.wheelFactorOut != null ? cfg.wheelFactorOut : 0.9;
        const state = { scale: 1, panX: 0, panY: 0 };

        function clampScale(s) {
            return Math.min(maxScale, Math.max(minScale, Number(s) || 1));
        }

        function apply() {
            if (world) world.style.transform = 'translate(' + state.panX + 'px, ' + state.panY + 'px) scale(' + state.scale + ')';
            if (zoomDisplay) zoomDisplay.textContent = Math.round(state.scale * 100) + '%';
            if (typeof cfg.onChange === 'function') cfg.onChange({ panX: state.panX, panY: state.panY, scale: state.scale });
        }

        function clientToWorld(clientX, clientY) {
            const rect = viewport ? viewport.getBoundingClientRect() : { left: 0, top: 0 };
            return {
                x: (clientX - rect.left - state.panX) / state.scale,
                y: (clientY - rect.top - state.panY) / state.scale
            };
        }

        function setZoom(nextScale, centerX, centerY) {
            const clamped = clampScale(nextScale);
            const rect = viewport ? viewport.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
            const cx = centerX !== undefined ? centerX - rect.left : rect.width / 2;
            const cy = centerY !== undefined ? centerY - rect.top : rect.height / 2;
            const wx = (cx - state.panX) / state.scale;
            const wy = (cy - state.panY) / state.scale;
            state.scale = clamped;
            state.panX = cx - wx * state.scale;
            state.panY = cy - wy * state.scale;
            apply();
        }

        function set(next, applyNow) {
            if (next && typeof next === 'object') {
                if (next.scale != null && Number.isFinite(Number(next.scale))) state.scale = clampScale(next.scale);
                if (next.panX != null && Number.isFinite(Number(next.panX))) state.panX = Number(next.panX);
                if (next.panY != null && Number.isFinite(Number(next.panY))) state.panY = Number(next.panY);
            }
            if (applyNow !== false) apply();
        }

        if (viewport && cfg.bindWheel !== false) {
            viewport.addEventListener('wheel', (e) => {
                e.preventDefault();
                setZoom(state.scale * (e.deltaY < 0 ? wheelIn : wheelOut), e.clientX, e.clientY);
            }, { passive: false });
        }

        return {
            state,
            apply,
            clientToWorld,
            setZoom,
            set,
            get: () => ({ panX: state.panX, panY: state.panY, scale: state.scale })
        };
    }

    function renderColorPalette(opts) {
        const cfg = opts || {};
        const colors = cfg.colors || PRESET_COLORS;
        const dataAttr = cfg.dataAttr || 'data-color';
        const inputId = cfg.inputId || 'color-picker';
        const swatchTransform = typeof cfg.swatchTransform === 'function' ? cfg.swatchTransform : null;
        const normalized = String(cfg.currentColor || '').toLowerCase();
        const isHex = /^#[0-9a-f]{6}$/i.test(normalized);
        const safeVal = isHex ? normalized : '#2563eb';
        const hexLabel = isHex
            ? (swatchTransform ? swatchTransform(safeVal) : safeVal).toUpperCase()
            : (cfg.emptyLabel || '기본');
        const resetHtml = cfg.allowReset
            ? '<button type="button" class="color-reset-btn" id="' + inputId + '-reset" title="기본 색상으로 초기화">' + escapeHtml(cfg.resetLabel || '초기화') + '</button>'
            : '';
        return '<div class="color-palette-wrap" data-palette-for="' + inputId + '">'
            + '<div class="color-grid">'
            + colors.map((c) => {
                const isActive = c.toLowerCase() === normalized ? ' active' : '';
                const displayColor = swatchTransform ? swatchTransform(c) : c;
                return '<div class="swatch' + isActive + '" role="button" tabindex="0" ' + dataAttr + '="' + c + '" style="background:' + displayColor + '" title="' + displayColor.toUpperCase() + '" aria-label="색상 ' + displayColor.toUpperCase() + '"></div>';
            }).join('')
            + '</div>'
            + '<div class="color-custom-row">'
            + '<input type="color" id="' + inputId + '" value="' + safeVal + '" title="사용자 지정 색상 선택" />'
            + '<span class="color-custom-label">Custom</span>'
            + '<span class="color-hex-code" id="' + inputId + '-hex">' + hexLabel + '</span>'
            + resetHtml
            + '</div></div>';
    }

    function bindColorPalette(opts) {
        const cfg = opts || {};
        const root = cfg.container || document;
        const dataAttr = cfg.dataAttr || 'data-color';
        const inputId = cfg.inputId || 'color-picker';
        const swatchTransform = typeof cfg.swatchTransform === 'function' ? cfg.swatchTransform : null;
        const wrap = root.querySelector('[data-palette-for="' + inputId + '"]');
        const picker = $(inputId);
        const hexBadge = $(inputId + '-hex');
        if (!wrap || !picker) return;

        const syncUI = (val) => {
            const lower = String(val || '').toLowerCase();
            if (/^#[0-9a-f]{6}$/i.test(lower)) {
                picker.value = lower;
                if (hexBadge) hexBadge.textContent = (swatchTransform ? swatchTransform(lower) : lower).toUpperCase();
            } else if (hexBadge) {
                hexBadge.textContent = cfg.emptyLabel || '기본';
            }
            wrap.querySelectorAll('.swatch').forEach((sw) => {
                sw.classList.toggle('active', (sw.getAttribute(dataAttr) || '').toLowerCase() === lower);
            });
        };

        const resetBtn = $(inputId + '-reset');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                syncUI('');
                if (typeof cfg.onReset === 'function') cfg.onReset();
                else if (typeof cfg.onChange === 'function') cfg.onChange('');
            });
        }

        wrap.querySelectorAll('.swatch[' + dataAttr + ']').forEach((sw) => {
            const applySwatch = () => {
                const color = sw.getAttribute(dataAttr);
                syncUI(color);
                if (typeof cfg.onChange === 'function') cfg.onChange(color);
            };
            sw.addEventListener('click', applySwatch);
            sw.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    applySwatch();
                }
            });
        });

        picker.addEventListener('input', (e) => {
            syncUI(e.target.value);
            if (typeof cfg.onInput === 'function') cfg.onInput(e.target.value);
        });
        picker.addEventListener('change', (e) => {
            syncUI(e.target.value);
            if (typeof cfg.onChange === 'function') cfg.onChange(e.target.value);
        });
    }

    function bindFileDrop(target, onLoad, opts) {
        const el = typeof target === 'string' ? $(target) : target;
        const cfg = opts || {};
        if (!el || typeof onLoad !== 'function') return;
        el.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (cfg.hoverClass) el.classList.add(cfg.hoverClass);
        });
        if (cfg.hoverClass) {
            el.addEventListener('dragleave', () => el.classList.remove(cfg.hoverClass));
        }
        el.addEventListener('drop', (e) => {
            e.preventDefault();
            if (cfg.hoverClass) el.classList.remove(cfg.hoverClass);
            const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
            if (!file) return;
            if (cfg.acceptRe && !cfg.acceptRe.test(file.name)) {
                if (cfg.rejectMsg) showToast(cfg.rejectMsg);
                return;
            }
            const reader = new FileReader();
            reader.onload = () => onLoad(String(reader.result || ''), file);
            reader.onerror = () => showToast('파일을 읽는 중 오류가 발생했습니다.');
            reader.readAsText(file);
        });
    }

    const GLOBAL_THEME_KEY = 'singlepage_theme_v1';

    function initTheme(opts) {
        const cfg = opts || {};
        const key = GLOBAL_THEME_KEY;
        const btn = cfg.btn === false
            ? null
            : (typeof cfg.btn === 'string' ? $(cfg.btn) : (cfg.btn || $('btn-theme-toggle')));
        const iconUse = typeof cfg.iconUse === 'string' ? $(cfg.iconUse) : (cfg.iconUse || $('theme-icon-use'));
        const darkHref = cfg.darkIcon || '#ic-dark-mode';
        const lightHref = cfg.lightIcon || '#ic-light-mode';
        const isHub = Boolean(cfg.isHub);
        let dark = true;

        function apply(nextDark, persist, fromSync) {
            dark = Boolean(nextDark);
            document.body.classList.toggle('dark-mode', dark);
            if (iconUse) iconUse.setAttribute('href', dark ? lightHref : darkHref);
            if (btn) btn.title = dark ? '라이트 모드로 전환' : '다크 모드로 전환';
            const themeVal = dark ? 'dark' : 'light';
            if (persist) {
                try { localStorage.setItem(key, themeVal); } catch (e) { }
                if (!fromSync && !isHub && global.parent && global.parent !== global) {
                    try { global.parent.postMessage({ type: 'sp-theme-sync', theme: themeVal }, '*'); } catch (e) { }
                }
            }
            if (typeof cfg.onChange === 'function') cfg.onChange(dark, Boolean(fromSync));
        }

        let initial = true;
        try {
            const saved = localStorage.getItem(key);
            if (saved === 'light' || saved === 'dark') {
                initial = saved === 'dark';
            } else {
                localStorage.setItem(key, 'dark');
            }
        } catch (e) { }
        apply(initial, false, false);

        if (btn) {
            btn.addEventListener('click', () => apply(!dark, true, false));
        }

        if (typeof global.addEventListener === 'function') {
            global.addEventListener('storage', (e) => {
                if (e && e.key === key && (e.newValue === 'dark' || e.newValue === 'light')) {
                    const next = e.newValue === 'dark';
                    if (next !== dark) apply(next, false, true);
                }
            });

            global.addEventListener('message', (e) => {
                const d = e && e.data;
                if (!d || d.type !== 'sp-theme-sync') return;
                if (d.theme !== 'dark' && d.theme !== 'light') return;
                const next = d.theme === 'dark';
                try { localStorage.setItem(key, d.theme); } catch (err) { }
                if (next !== dark) apply(next, false, true);
                if (isHub && typeof cfg.onSyncMessage === 'function') {
                    cfg.onSyncMessage(next, e.source);
                }
            });
        }

        return {
            isDark: () => dark,
            apply: (nextDark, persist) => apply(nextDark, persist, false),
            toggle: () => apply(!dark, true, false)
        };
    }

    function bindInspectorToggle(opts) {
        const cfg = opts || {};
        const btn = cfg.btn === false
            ? null
            : (typeof cfg.btn === 'string' ? $(cfg.btn) : (cfg.btn || $('btn-toggle-inspector')));
        const aside = typeof cfg.aside === 'string' ? $(cfg.aside) : (cfg.aside || $('inspector'));
        const side = cfg.side === 'left' ? 'left' : 'right';
        const bp = cfg.collapseBreakpoint != null ? cfg.collapseBreakpoint : 900;
        const collapseLabel = cfg.collapseLabel || '속성 패널 접기';
        const expandLabel = cfg.expandLabel || '속성 패널 펼치기';
        if (!aside) return null;

        if (bp > 0 && global.innerWidth <= bp) {
            aside.classList.add('collapsed');
        }

        const panelId = aside.id || ('panel-' + side);
        const handleId = panelId === 'inspector' ? 'sp-inspector-handle' : ('sp-handle-' + panelId);
        let wrap = null;
        let handleBtn = null;
        if (cfg.edgeHandle !== false && aside.parentNode) {
            wrap = aside.parentNode.querySelector('.sp-inspector-handle-wrap[data-for="' + panelId + '"]');
            if (!wrap) {
                wrap = document.createElement('div');
                wrap.className = 'sp-inspector-handle-wrap' + (side === 'left' ? ' side-left' : '');
                wrap.setAttribute('data-for', panelId);
                handleBtn = document.createElement('button');
                handleBtn.type = 'button';
                handleBtn.id = handleId;
                handleBtn.className = 'sp-inspector-handle';
                handleBtn.innerHTML = '<span class="sp-inspector-handle-chevron" aria-hidden="true">&#8250;</span>';
                wrap.appendChild(handleBtn);
                if (side === 'left') {
                    aside.parentNode.insertBefore(wrap, aside.nextSibling);
                } else {
                    aside.parentNode.insertBefore(wrap, aside);
                }
            } else {
                handleBtn = wrap.querySelector('.sp-inspector-handle');
            }
        }

        const syncState = () => {
            const collapsed = aside.classList.contains('collapsed');
            if (wrap) wrap.classList.toggle('is-collapsed', collapsed);
            if (handleBtn) {
                const label = collapsed ? expandLabel : collapseLabel;
                handleBtn.title = label;
                handleBtn.setAttribute('aria-label', label);
                handleBtn.setAttribute('aria-expanded', String(!collapsed));
            }
            if (typeof cfg.onToggle === 'function') cfg.onToggle(collapsed);
        };

        const toggle = () => {
            aside.classList.toggle('collapsed');
            syncState();
        };

        if (handleBtn) {
            handleBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
            handleBtn.addEventListener('mousedown', (e) => e.stopPropagation());
            handleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggle();
            });
        }
        if (btn) {
            btn.addEventListener('click', toggle);
        }

        if (typeof MutationObserver !== 'undefined') {
            const mo = new MutationObserver(syncState);
            mo.observe(aside, { attributes: true, attributeFilter: ['class'] });
        }

        syncState();
        return { toggle, sync: syncState, handle: handleBtn };
    }

    function bindConfirmReset(opts) {
        const cfg = opts || {};
        const btn = typeof cfg.btn === 'string' ? $(cfg.btn) : (cfg.btn || $('btn-reset'));
        const labelEl = typeof cfg.labelEl === 'string' ? $(cfg.labelEl) : (cfg.labelEl || $('reset-label'));
        const idleText = cfg.idleText || '초기화';
        const confirmText = cfg.confirmText || '정말 초기화?';
        const timeout = cfg.timeout || 3000;
        let timer = null;
        if (!btn) return;
        btn.addEventListener('click', () => {
            if (!btn.classList.contains('confirming')) {
                btn.classList.add('confirming');
                if (labelEl) labelEl.textContent = confirmText;
                clearTimeout(timer);
                timer = setTimeout(() => {
                    btn.classList.remove('confirming');
                    if (labelEl) labelEl.textContent = idleText;
                }, timeout);
                return;
            }
            clearTimeout(timer);
            btn.classList.remove('confirming');
            if (labelEl) labelEl.textContent = idleText;
            if (typeof cfg.onConfirm === 'function') cfg.onConfirm();
        });
    }

    function bindFileOpen(opts) {
        const cfg = opts || {};
        const btn = typeof cfg.btn === 'string' ? $(cfg.btn) : (cfg.btn || $('btn-open'));
        const input = typeof cfg.input === 'string' ? $(cfg.input) : (cfg.input || $('file-input'));
        if (!input) return;
        if (btn) btn.addEventListener('click', () => input.click());
        input.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                if (typeof cfg.onLoad === 'function') cfg.onLoad(String(reader.result || ''), file);
            };
            reader.onerror = () => {
                if (typeof cfg.onError === 'function') cfg.onError(file);
                else showToast('파일을 읽는 중 오류가 발생했습니다.');
            };
            reader.readAsText(file);
            e.target.value = '';
        });
    }

    function createLineGutter(opts) {
        const { textarea, gutter, cursorEl, onUpdate } = opts;
        let renderedCount = 0;
        let activeIdx = -1;

        function updateActive() {
            const val = textarea.value || '';
            const start = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : 0;
            const end = typeof textarea.selectionEnd === 'number' ? textarea.selectionEnd : start;
            const before = val.slice(0, start).split(/\r?\n/);
            const line = before.length;
            const col = before[before.length - 1].length + 1;
            const selLen = Math.max(0, end - start);
            if (cursorEl) {
                cursorEl.textContent = 'Ln ' + line + ', Col ' + col + (selLen > 0 ? ' (' + selLen + '자 선택)' : '');
            }
            if (activeIdx >= 0 && gutter.children[activeIdx]) gutter.children[activeIdx].classList.remove('active');
            const next = line - 1;
            if (gutter.children[next]) {
                gutter.children[next].classList.add('active');
                activeIdx = next;
            } else {
                activeIdx = -1;
            }
            if (typeof onUpdate === 'function') onUpdate({ line, col, selLen });
        }

        function render() {
            const count = Math.max(1, (textarea.value || '').split(/\r?\n/).length);
            if (count !== renderedCount) {
                const parts = [];
                for (let i = 1; i <= count; i++) parts.push('<span class="line-num">' + i + '</span>');
                gutter.innerHTML = parts.join('');
                renderedCount = count;
                activeIdx = -1;
            }
            updateActive();
            gutter.scrollTop = textarea.scrollTop;
        }

        textarea.addEventListener('scroll', () => { gutter.scrollTop = textarea.scrollTop; });
        ['click', 'keyup', 'select', 'focus'].forEach((ev) => textarea.addEventListener(ev, updateActive));
        gutter.addEventListener('wheel', (e) => {
            textarea.scrollTop += e.deltaY;
            gutter.scrollTop = textarea.scrollTop;
            e.preventDefault();
        }, { passive: false });

        return { render, updateActive };
    }

    function injectAppMeta(opts) {
        if (typeof document === 'undefined' || !document.body) return null;
        const cfg = opts || {};
        const getMeta = (name) => {
            const el = document.querySelector('meta[name="' + name + '"]');
            return el ? String(el.getAttribute('content') || '').trim() : '';
        };
        const version = String(cfg.version || getMeta('sp-version') || '').trim();
        const updated = String(cfg.updatedAt || getMeta('sp-updated') || '').trim();
        if (!version && !updated) return null;

        const host = (typeof cfg.container === 'string' ? $(cfg.container) : cfg.container)
            || $('canvas-container')
            || $('viewport')
            || $('editor-workspace')
            || $('stage')
            || document.querySelector('.workspace')
            || document.body;
        if (!host) return null;

        host.classList.add('sp-meta-host');
        if (host.id === 'stage' || host.id === 'editor-workspace') {
            host.classList.add('sp-meta-pad');
        }

        let el = $('sp-app-meta');
        if (!el) {
            el = document.createElement('div');
            el.id = 'sp-app-meta';
            el.className = 'sp-app-meta';
            el.setAttribute('aria-hidden', 'true');
            host.appendChild(el);
        }
        const parts = [];
        if (version) parts.push(version.startsWith('v') ? version : 'v' + version);
        if (updated) parts.push(updated);
        el.textContent = parts.join(' · ');
        return el;
    }

    const SYNTAX_LANGUAGES = [
        { id: 'plain', label: 'TEXT', name: '일반 텍스트' },
        { id: 'sql', label: 'SQL', name: 'SQL (Oracle / MyBatis)' },
        { id: 'json', label: 'JSON', name: 'JSON' },
        { id: 'js', label: 'JS', name: 'JavaScript / TS' },
        { id: 'java', label: 'JAVA', name: 'Java' },
        { id: 'cpp', label: 'C++', name: 'C / C++' },
        { id: 'html', label: 'HTML', name: 'HTML / XML' },
        { id: 'css', label: 'CSS', name: 'CSS' },
        { id: 'markdown', label: 'MD', name: 'Markdown' },
        { id: 'yaml', label: 'YAML', name: 'YAML / Properties' },
        { id: 'bash', label: 'BASH', name: 'Bash / Shell' }
    ];

    const SYNTAX_THEMES = [
        { id: 'default', label: '기본 Slate' },
        { id: 'ocean', label: 'Ocean' },
        { id: 'monokai', label: 'Monokai' },
        { id: 'pastel', label: 'Pastel' }
    ];

    const SQL_KW = new Set([
        'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'AS', 'ON', 'USING',
        'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'GROUP', 'BY', 'ORDER', 'HAVING',
        'ASC', 'DESC', 'DISTINCT', 'UNION', 'ALL', 'INTERSECT', 'MINUS', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
        'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'MERGE', 'CREATE', 'REPLACE', 'ALTER', 'DROP',
        'TABLE', 'VIEW', 'INDEX', 'SEQUENCE', 'PROCEDURE', 'FUNCTION', 'PACKAGE', 'BODY', 'TRIGGER',
        'DECLARE', 'BEGIN', 'EXCEPTION', 'RETURN', 'RETURNS', 'CURSOR', 'OPEN', 'FETCH', 'CLOSE', 'LOOP',
        'FOR', 'WHILE', 'IF', 'ELSIF', 'EXIT', 'CONTINUE', 'COMMIT', 'ROLLBACK', 'SAVEPOINT', 'PRAGMA',
        'EXISTS', 'BETWEEN', 'LIKE', 'ESCAPE', 'CONNECT', 'START', 'WITH', 'PRIOR', 'NOCYCLE', 'OVER', 'PARTITION',
        'VARCHAR2', 'VARCHAR', 'CHAR', 'NUMBER', 'INTEGER', 'DATE', 'TIMESTAMP', 'CLOB', 'BLOB', 'BOOLEAN', 'ROWTYPE', 'TYPE'
    ]);

    const SQL_FN = new Set([
        'NVL', 'NVL2', 'DECODE', 'COALESCE', 'NULLIF', 'TO_CHAR', 'TO_DATE', 'TO_NUMBER', 'TO_CLOB',
        'SUBSTR', 'INSTR', 'TRIM', 'LTRIM', 'RTRIM', 'LPAD', 'RPAD', 'REPLACE', 'UPPER', 'LOWER', 'INITCAP', 'LENGTH',
        'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'TRUNC', 'FLOOR', 'CEIL', 'MOD', 'ABS',
        'SYSDATE', 'SYSTIMESTAMP', 'ROWNUM', 'ROWID', 'ROW_NUMBER', 'RANK', 'DENSE_RANK', 'LISTAGG', 'LAG', 'LEAD'
    ]);

    const JS_KW = new Set([
        'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default',
        'break', 'continue', 'class', 'extends', 'new', 'this', 'super', 'try', 'catch', 'finally', 'throw',
        'async', 'await', 'import', 'export', 'from', 'as', 'typeof', 'instanceof', 'in', 'of', 'void', 'delete',
        'true', 'false', 'null', 'undefined', 'interface', 'type', 'enum', 'implements', 'readonly', 'public', 'private'
    ]);

    const JAVA_KW = new Set([
        'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'const',
        'continue', 'default', 'do', 'double', 'else', 'enum', 'extends', 'final', 'finally', 'float',
        'for', 'goto', 'if', 'implements', 'import', 'instanceof', 'int', 'interface', 'long', 'native',
        'new', 'package', 'private', 'protected', 'public', 'record', 'return', 'sealed', 'short', 'static',
        'strictfp', 'super', 'switch', 'synchronized', 'this', 'throw', 'throws', 'transient', 'try', 'var',
        'void', 'volatile', 'while', 'yield', 'true', 'false', 'null'
    ]);

    const CPP_KW = new Set([
        'alignas', 'alignof', 'and', 'asm', 'auto', 'bool', 'break', 'case', 'catch', 'char', 'char16_t',
        'char32_t', 'class', 'const', 'consteval', 'constexpr', 'constinit', 'const_cast', 'continue',
        'decltype', 'default', 'delete', 'do', 'double', 'dynamic_cast', 'else', 'enum', 'explicit', 'export',
        'extern', 'false', 'float', 'for', 'friend', 'goto', 'if', 'inline', 'int', 'long', 'mutable',
        'namespace', 'new', 'noexcept', 'nullptr', 'operator', 'override', 'final', 'private', 'protected',
        'public', 'register', 'reinterpret_cast', 'return', 'short', 'signed', 'sizeof', 'static',
        'static_assert', 'static_cast', 'struct', 'switch', 'template', 'this', 'thread_local', 'throw',
        'true', 'try', 'typedef', 'typeid', 'typename', 'union', 'unsigned', 'using', 'virtual', 'void',
        'volatile', 'wchar_t', 'while', 'size_t', 'int8_t', 'int16_t', 'int32_t', 'int64_t', 'uint8_t',
        'uint16_t', 'uint32_t', 'uint64_t', 'std'
    ]);

    const BASH_KW = new Set([
        'if', 'then', 'else', 'elif', 'fi', 'for', 'do', 'done', 'while', 'until', 'case', 'esac', 'in',
        'function', 'export', 'local', 'readonly', 'return', 'exit', 'set', 'unset', 'shift', 'source',
        'echo', 'printf', 'cd', 'pwd', 'ls', 'cp', 'mv', 'rm', 'mkdir', 'cat', 'head', 'tail', 'grep', 'sed', 'awk',
        'find', 'xargs', 'chmod', 'chown', 'curl', 'git', 'node', 'npm', 'npx', 'docker', 'kubectl', 'sudo', 'ssh'
    ]);

    function hlSpan(cls, raw) {
        return '<span class="' + cls + '">' + escapeHtml(raw) + '</span>';
    }

    function hlByRegex(text, re, mapper) {
        let out = '';
        let last = 0;
        let m;
        re.lastIndex = 0;
        while ((m = re.exec(text)) !== null) {
            if (m.index > last) out += escapeHtml(text.slice(last, m.index));
            out += mapper(m);
            last = m.index + m[0].length;
            if (m[0].length === 0) re.lastIndex++;
        }
        if (last < text.length) out += escapeHtml(text.slice(last));
        return out;
    }

    function highlightCode(text, lang) {
        const src = String(text == null ? '' : text);
        const l = String(lang || 'plain').toLowerCase();
        if (!src) return '';
        if (l === 'plain' || l === 'text') return escapeHtml(src);

        if (l === 'sql') {
            const re = /(--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|(?:#|\$)\{[^}]+\}|:[A-Za-z_][A-Za-z0-9_$#]*|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_$#]*\b)/g;
            return hlByRegex(src, re, (m) => {
                const tok = m[0];
                if (tok.startsWith('--') || tok.startsWith('/*')) return hlSpan('sp-hl-cmt', tok);
                if (tok.startsWith("'")) return hlSpan('sp-hl-str', tok);
                if (tok.startsWith(':') || tok.startsWith('#{') || tok.startsWith('${')) return hlSpan('sp-hl-attr', tok);
                if (/^\d/.test(tok)) return hlSpan('sp-hl-num', tok);
                const up = tok.toUpperCase();
                if (SQL_KW.has(up)) return hlSpan('sp-hl-kw', tok);
                if (SQL_FN.has(up)) return hlSpan('sp-hl-fn', tok);
                return escapeHtml(tok);
            });
        }

        if (l === 'json') {
            const re = /("(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
            return hlByRegex(src, re, (m) => {
                const tok = m[0];
                if (tok.startsWith('"')) {
                    const after = src.slice(m.index + tok.length);
                    return /^\s*:/.test(after) ? hlSpan('sp-hl-fn', tok) : hlSpan('sp-hl-str', tok);
                }
                if (/^(?:true|false|null)$/.test(tok)) return hlSpan('sp-hl-kw', tok);
                return hlSpan('sp-hl-num', tok);
            });
        }

        if (l === 'js' || l === 'ts' || l === 'javascript') {
            const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/g;
            return hlByRegex(src, re, (m) => {
                const tok = m[0];
                if (tok.startsWith('//') || tok.startsWith('/*')) return hlSpan('sp-hl-cmt', tok);
                if (tok[0] === "'" || tok[0] === '"' || tok[0] === '`') return hlSpan('sp-hl-str', tok);
                if (/^\d/.test(tok)) return hlSpan('sp-hl-num', tok);
                if (JS_KW.has(tok)) return hlSpan('sp-hl-kw', tok);
                if (src[m.index + tok.length] === '(') return hlSpan('sp-hl-fn', tok);
                return escapeHtml(tok);
            });
        }

        if (l === 'java') {
            const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"""[\s\S]*?"""|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|@[A-Za-z_][A-Za-z0-9_]*|\b0x[0-9a-fA-F_]+[lL]?\b|\b\d[\d_]*(?:\.[\d_]+)?[fFdDlL]?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/g;
            return hlByRegex(src, re, (m) => {
                const tok = m[0];
                if (tok.startsWith('//') || tok.startsWith('/*')) return hlSpan('sp-hl-cmt', tok);
                if (tok[0] === '"' || tok[0] === "'") return hlSpan('sp-hl-str', tok);
                if (tok.startsWith('@')) return hlSpan('sp-hl-attr', tok);
                if (/^\d/.test(tok)) return hlSpan('sp-hl-num', tok);
                if (JAVA_KW.has(tok)) return hlSpan('sp-hl-kw', tok);
                if (src[m.index + tok.length] === '(' || /^[A-Z][A-Za-z0-9_]*$/.test(tok)) return hlSpan('sp-hl-fn', tok);
                return escapeHtml(tok);
            });
        }

        if (l === 'cpp' || l === 'c++' || l === 'c') {
            const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|^[ \t]*#[ \t]*[a-zA-Z_]+[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b0x[0-9a-fA-F']+[uUlL]*\b|\b\d[\d']*(?:\.[\d']+)?(?:[eE][+-]?\d+)?[fFlLuU]*\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/gm;
            return hlByRegex(src, re, (m) => {
                const tok = m[0];
                if (tok.startsWith('//') || tok.startsWith('/*')) return hlSpan('sp-hl-cmt', tok);
                if (/^[ \t]*#/.test(tok)) return hlSpan('sp-hl-attr', tok);
                if (tok[0] === '"' || tok[0] === "'") return hlSpan('sp-hl-str', tok);
                if (/^\d/.test(tok)) return hlSpan('sp-hl-num', tok);
                if (CPP_KW.has(tok)) return hlSpan('sp-hl-kw', tok);
                if (src[m.index + tok.length] === '(') return hlSpan('sp-hl-fn', tok);
                return escapeHtml(tok);
            });
        }

        if (l === 'html' || l === 'xml') {
            const re = /(<!--[\s\S]*?-->|<\/?[A-Za-z][A-Za-z0-9:_-]*(?:\s+[^>]*?)?\/?>)/g;
            return hlByRegex(src, re, (m) => {
                const tok = m[0];
                if (tok.startsWith('<!--')) return hlSpan('sp-hl-cmt', tok);
                const innerRe = /(<\/?|\/>|>|[A-Za-z_:][A-Za-z0-9:._-]*(?=\s*=)|"(?:\\.|[^"])*"|'(?:\\.|[^'])*')/g;
                let firstTag = true;
                return hlByRegex(tok, innerRe, (im) => {
                    const part = im[0];
                    if (part === '<' || part === '</' || part === '>' || part === '/>') return hlSpan('sp-hl-kw', part);
                    if (part[0] === '"' || part[0] === "'") return hlSpan('sp-hl-str', part);
                    return hlSpan('sp-hl-attr', part);
                }).replace(/(<span class="sp-hl-kw">&lt;\/?<\/span>)([A-Za-z][A-Za-z0-9:_-]*)/, (_, br, tagName) => {
                    firstTag = false;
                    return br + '<span class="sp-hl-fn">' + tagName + '</span>';
                });
            });
        }

        if (l === 'css') {
            const re = /(\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|@[a-zA-Z-]+|#[0-9a-fA-F]{3,8}\b|[a-zA-Z-]+(?=\s*:)|\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%|s|ms|deg|fr)?\b)/g;
            return hlByRegex(src, re, (m) => {
                const tok = m[0];
                if (tok.startsWith('/*')) return hlSpan('sp-hl-cmt', tok);
                if (tok[0] === "'" || tok[0] === '"') return hlSpan('sp-hl-str', tok);
                if (tok.startsWith('@')) return hlSpan('sp-hl-kw', tok);
                if (tok.startsWith('#') || /^\d/.test(tok)) return hlSpan('sp-hl-num', tok);
                return hlSpan('sp-hl-attr', tok);
            });
        }

        if (l === 'markdown' || l === 'md') {
            return src.split('\n').map((line) => {
                if (/^\s*```/.test(line)) return hlSpan('sp-hl-cmt', line);
                if (/^\s*#{1,6}\s/.test(line)) return hlSpan('sp-hl-fn', line);
                if (/^\s*>\s?/.test(line)) return hlSpan('sp-hl-cmt', line);
                const inlineRe = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|^\s*(?:[-*+]|\d+\.)\s)/g;
                return hlByRegex(line, inlineRe, (m) => {
                    const tok = m[0];
                    if (tok.startsWith('`')) return hlSpan('sp-hl-str', tok);
                    if (tok.startsWith('**')) return hlSpan('sp-hl-kw', tok);
                    if (tok.startsWith('[')) return hlSpan('sp-hl-attr', tok);
                    return hlSpan('sp-hl-kw', tok);
                });
            }).join('\n');
        }

        if (l === 'yaml' || l === 'yml' || l === 'properties') {
            return src.split('\n').map((line) => {
                if (/^\s*#/.test(line)) return hlSpan('sp-hl-cmt', line);
                const re = /(#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|^[ \t-]*[A-Za-z0-9_.-]+(?=\s*[:=])|\b(?:true|false|null|yes|no)\b|\b-?\d+(?:\.\d+)?\b)/g;
                return hlByRegex(line, re, (m) => {
                    const tok = m[0];
                    if (tok.startsWith('#')) return hlSpan('sp-hl-cmt', tok);
                    if (tok[0] === '"' || tok[0] === "'") return hlSpan('sp-hl-str', tok);
                    if (/^(?:true|false|null|yes|no)$/i.test(tok)) return hlSpan('sp-hl-kw', tok);
                    if (/^-?\d/.test(tok)) return hlSpan('sp-hl-num', tok);
                    return hlSpan('sp-hl-fn', tok);
                });
            }).join('\n');
        }

        if (l === 'bash' || l === 'sh' || l === 'shell') {
            const re = /(#[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\$\{[^}]+\}|\$[A-Za-z_][A-Za-z0-9_]*|--?[A-Za-z0-9_-]+|\b[A-Za-z_][A-Za-z0-9_-]*\b)/g;
            return hlByRegex(src, re, (m) => {
                const tok = m[0];
                if (tok.startsWith('#')) return hlSpan('sp-hl-cmt', tok);
                if (tok[0] === "'" || tok[0] === '"') return hlSpan('sp-hl-str', tok);
                if (tok.startsWith('$')) return hlSpan('sp-hl-attr', tok);
                if (tok.startsWith('-')) return hlSpan('sp-hl-num', tok);
                if (BASH_KW.has(tok)) return hlSpan('sp-hl-kw', tok);
                return escapeHtml(tok);
            });
        }

        return escapeHtml(src);
    }

    /**
     * 경량 IndexedDB Key-Value 스토어 (오프라인 대용량 Base64/바이너리 저장용)
     * - file:// 또는 보안 정책으로 indexedDB 접근 거부 시 안전하게 실패 처리
     */
    function createKvStore(dbName, storeName) {
        const sName = storeName || 'kv';
        let dbPromise = null;
        let available = null; // null | true | false

        function open() {
            if (available === false) return Promise.reject(new Error('IndexedDB unavailable'));
            if (dbPromise) return dbPromise;
            dbPromise = new Promise((resolve, reject) => {
                if (typeof indexedDB === 'undefined') {
                    available = false;
                    reject(new Error('IndexedDB unsupported'));
                    return;
                }
                let req;
                try {
                    req = indexedDB.open(dbName, 1);
                } catch (err) {
                    available = false;
                    reject(err);
                    return;
                }
                req.onupgradeneeded = () => {
                    const db = req.result;
                    if (!db.objectStoreNames.contains(sName)) {
                        db.createObjectStore(sName);
                    }
                };
                req.onsuccess = () => {
                    available = true;
                    resolve(req.result);
                };
                req.onerror = () => {
                    available = false;
                    reject(req.error || new Error('IndexedDB open failed'));
                };
                req.onblocked = () => {
                    available = false;
                    reject(new Error('IndexedDB blocked'));
                };
            });
            return dbPromise;
        }

        function tx(mode, runner) {
            return open().then((db) => new Promise((resolve, reject) => {
                try {
                    const t = db.transaction(sName, mode);
                    const store = t.objectStore(sName);
                    const req = runner(store);
                    t.oncomplete = () => resolve(req && 'result' in req ? req.result : undefined);
                    t.onerror = () => reject(t.error || new Error('IndexedDB tx error'));
                    t.onabort = () => reject(t.error || new Error('IndexedDB tx abort'));
                } catch (err) {
                    reject(err);
                }
            }));
        }

        return {
            isAvailable: () => available !== false,
            ready: () => open().then(() => true).catch(() => false),
            get: (key) => tx('readonly', (s) => s.get(key)),
            put: (key, val) => tx('readwrite', (s) => s.put(val, key)),
            del: (key) => tx('readwrite', (s) => s.delete(key)),
            clear: () => tx('readwrite', (s) => s.clear()),
            keys: () => tx('readonly', (s) => s.getAllKeys()),
            getMany: (keys) => {
                const list = Array.isArray(keys) ? keys : [];
                if (!list.length) return Promise.resolve({});
                return open().then((db) => new Promise((resolve, reject) => {
                    try {
                        const t = db.transaction(sName, 'readonly');
                        const store = t.objectStore(sName);
                        const out = {};
                        list.forEach((k) => {
                            const req = store.get(k);
                            req.onsuccess = () => { if (req.result !== undefined) out[k] = req.result; };
                        });
                        t.oncomplete = () => resolve(out);
                        t.onerror = () => reject(t.error);
                    } catch (err) {
                        reject(err);
                    }
                }));
            },
            putMany: (entries) => {
                const list = Array.isArray(entries) ? entries : Object.entries(entries || {});
                if (!list.length) return Promise.resolve();
                return open().then((db) => new Promise((resolve, reject) => {
                    try {
                        const t = db.transaction(sName, 'readwrite');
                        const store = t.objectStore(sName);
                        list.forEach(([k, v]) => store.put(v, k));
                        t.oncomplete = () => resolve();
                        t.onerror = () => reject(t.error);
                    } catch (err) {
                        reject(err);
                    }
                }));
            },
            prune: (keepSet) => {
                const keep = keepSet instanceof Set ? keepSet : new Set(keepSet || []);
                return open().then((db) => new Promise((resolve, reject) => {
                    try {
                        const t = db.transaction(sName, 'readwrite');
                        const store = t.objectStore(sName);
                        const req = store.getAllKeys();
                        req.onsuccess = () => {
                            (req.result || []).forEach((k) => {
                                if (!keep.has(k)) store.delete(k);
                            });
                        };
                        t.oncomplete = () => resolve();
                        t.onerror = () => reject(t.error);
                    } catch (err) {
                        reject(err);
                    }
                }));
            }
        };
    }

    function ensureSheetTabsMarkup(cfg) {
        if (typeof document === 'undefined' || !document.body) return;
        const barId = cfg.barId || 'sheet-tabs-bar';
        const addBtnId = cfg.addBtnId || 'btn-add-sheet';
        const listId = cfg.listId || 'sheet-tabs-list';
        const modalId = cfg.modalId || 'sheet-delete-modal';
        const msgId = cfg.msgId || 'sheet-delete-msg';
        const closeXId = cfg.closeXId || 'btn-sheet-del-x';
        const cancelId = cfg.cancelId || 'btn-sheet-del-cancel';
        const confirmId = cfg.confirmId || 'btn-sheet-del-confirm';

        if (!$(barId) && !$(listId)) {
            const mount = (typeof cfg.mountTarget === 'string' ? $(cfg.mountTarget) : cfg.mountTarget)
                || document.querySelector('.main-stage-col');
            if (mount) {
                const bar = document.createElement('div');
                bar.id = barId;
                bar.setAttribute('role', 'tablist');
                bar.setAttribute('aria-label', '시트 탭');
                bar.innerHTML =
                    '<button type="button" class="sheet-add-btn" id="' + addBtnId + '" title="새 시트 추가" aria-label="새 시트 추가">'
                    + iconSvg('ic-add')
                    + '</button>'
                    + '<div id="' + listId + '"></div>';
                mount.appendChild(bar);
            }
        }

        if (!$(modalId)) {
            const modal = document.createElement('div');
            modal.id = modalId;
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.setAttribute('aria-labelledby', modalId + '-title');
            modal.innerHTML =
                '<div class="confirm-dialog">'
                + '<div class="confirm-header">'
                + '<span id="' + modalId + '-title">시트 삭제 확인</span>'
                + '<button type="button" class="sheet-del-x" id="' + closeXId + '" title="닫기" aria-label="닫기">'
                + iconSvg('ic-close', 'icon-sm')
                + '</button>'
                + '</div>'
                + '<div class="confirm-body">'
                + '<p id="' + msgId + '"></p>'
                + '<p class="confirm-sub">' + escapeHtml(cfg.deleteSubText || '삭제 후 Ctrl+Z(실행취소)로 복원할 수 있습니다.') + '</p>'
                + '</div>'
                + '<div class="confirm-actions">'
                + '<button type="button" id="' + cancelId + '">취소</button>'
                + '<button type="button" class="danger" id="' + confirmId + '">삭제</button>'
                + '</div>'
                + '</div>';
            document.body.appendChild(modal);
        }
    }

    function createSheetTabsUI(opts) {
        const cfg = opts || {};
        ensureSheetTabsMarkup(cfg);
        const tabsList = $(cfg.listId || 'sheet-tabs-list');
        const addBtn = $(cfg.addBtnId || 'btn-add-sheet');
        const modal = $(cfg.modalId || 'sheet-delete-modal');
        const msgEl = $(cfg.msgId || 'sheet-delete-msg');
        const btnX = $(cfg.closeXId || 'btn-sheet-del-x');
        const btnCancel = $(cfg.cancelId || 'btn-sheet-del-cancel');
        const btnConfirm = $(cfg.confirmId || 'btn-sheet-del-confirm');
        const selMove = $(cfg.moveSelectId || 'sel-move-sheet');
        const btnMove = $(cfg.moveBtnId || 'btn-move-sheet');
        const btnCopy = $(cfg.copyBtnId || 'btn-copy-sheet');

        let pendingDeleteId = null;
        let lastMoveTargetId = '';

        function getSheets() {
            const list = typeof cfg.getSheets === 'function' ? cfg.getSheets() : [];
            return Array.isArray(list) ? list : [];
        }

        function getActiveId() {
            return typeof cfg.getActiveId === 'function' ? cfg.getActiveId() : '';
        }

        function getNextSheetName() {
            const sheets = getSheets();
            const names = new Set(sheets.map(s => String((s && s.name) || '').trim()));
            let n = sheets.length + 1;
            while (names.has('시트 ' + n)) n++;
            return '시트 ' + n;
        }

        function closeDeleteModal() {
            pendingDeleteId = null;
            if (modal) modal.classList.remove('open');
        }

        function openDeleteModal(sheet, summary) {
            if (!sheet || !modal) return;
            pendingDeleteId = sheet.id;
            if (msgEl) {
                const detail = (summary && summary.detail) || ('아이템 ' + ((summary && summary.total) || 0) + '개');
                msgEl.innerHTML = '<b>\'' + escapeHtml(sheet.name || '시트') + '\'</b> 시트에 <b>' + escapeHtml(detail) + '</b>가 포함되어 있습니다.<br/>시트와 내부 아이템을 모두 삭제할까요?';
            }
            modal.classList.add('open');
        }

        function requestDelete(sheetId) {
            const sheets = getSheets();
            if (sheets.length <= 1) {
                showToast('시트가 1개 이하인 경우 삭제할 수 없습니다.');
                return 'blocked';
            }
            const target = sheets.find(s => s && s.id === sheetId);
            if (!target) return 'missing';
            const summary = typeof cfg.getItemSummary === 'function' ? cfg.getItemSummary(target) : { total: 0, detail: '' };
            if (summary && summary.total > 0) {
                openDeleteModal(target, summary);
                return 'confirm';
            }
            if (typeof cfg.onDelete === 'function') cfg.onDelete(sheetId);
            return 'deleted';
        }

        function startInlineRename(sheetId, tabEl) {
            const sheets = getSheets();
            const sh = sheets.find(s => s && s.id === sheetId);
            if (!sh || !tabEl) return;
            const nameSpan = tabEl.querySelector('.sheet-tab-name');
            if (!nameSpan) return;
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.className = 'sheet-tab-input';
            inp.value = sh.name || '';
            inp.maxLength = 40;
            nameSpan.replaceWith(inp);
            inp.focus();
            inp.select();
            let doneFlag = false;
            const finish = (apply) => {
                if (doneFlag) return;
                doneFlag = true;
                if (apply) {
                    const val = inp.value.trim();
                    if (val && val !== sh.name && typeof cfg.onRename === 'function') {
                        cfg.onRename(sheetId, val);
                        return;
                    }
                }
                renderTabs();
            };
            inp.addEventListener('pointerdown', (e) => e.stopPropagation());
            inp.addEventListener('click', (e) => e.stopPropagation());
            inp.addEventListener('keydown', (e) => {
                e.stopPropagation();
                if (e.key === 'Enter') { e.preventDefault(); finish(true); }
                else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
            });
            inp.addEventListener('blur', () => finish(true));
        }

        function renderTabs() {
            if (!tabsList) return;
            tabsList.innerHTML = '';
            const frag = document.createDocumentFragment();
            const sheets = getSheets();
            const activeId = getActiveId();
            const canDelete = sheets.length > 1;
            sheets.forEach(sh => {
                const isActive = sh.id === activeId;
                const summary = typeof cfg.getItemSummary === 'function' ? cfg.getItemSummary(sh) : { total: 0 };
                const tab = document.createElement('div');
                tab.className = 'sheet-tab' + (isActive ? ' active' : '');
                tab.dataset.sheetId = sh.id;
                tab.setAttribute('role', 'tab');
                tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
                tab.title = (sh.name || '시트') + ' (더블클릭하여 이름 변경)';

                const nameSpan = document.createElement('span');
                nameSpan.className = 'sheet-tab-name';
                nameSpan.textContent = sh.name || '시트';
                tab.appendChild(nameSpan);

                if (summary && summary.total > 0) {
                    const badge = document.createElement('span');
                    badge.className = 'sheet-tab-count';
                    badge.textContent = String(summary.total);
                    tab.appendChild(badge);
                }

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'sheet-tab-del';
                delBtn.disabled = !canDelete;
                delBtn.title = canDelete ? ('\'' + (sh.name || '시트') + '\' 시트 삭제') : '시트가 1개 이하인 경우 삭제할 수 없습니다';
                delBtn.setAttribute('aria-label', '\'' + (sh.name || '시트') + '\' 시트 삭제');
                delBtn.innerHTML = iconSvg('ic-close', 'icon-sm');
                delBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    requestDelete(sh.id);
                });
                tab.appendChild(delBtn);

                tab.addEventListener('click', () => {
                    if (!isActive && typeof cfg.onSwitch === 'function') cfg.onSwitch(sh.id);
                });
                tab.addEventListener('dblclick', (e) => {
                    if (e.target.closest('.sheet-tab-del') || e.target.closest('.sheet-tab-input')) return;
                    e.stopPropagation();
                    startInlineRename(sh.id, tab);
                });
                frag.appendChild(tab);
            });
            tabsList.appendChild(frag);
        }

        function syncMoveControls(hasMovable) {
            if (!selMove || (!btnMove && !btnCopy)) return;
            const activeId = getActiveId();
            const others = getSheets().filter(s => s && s.id !== activeId);
            if (!others.length) {
                selMove.innerHTML = '<option value="">대상 시트 없음</option>';
                selMove.value = '';
                selMove.disabled = true;
                if (btnMove) btnMove.disabled = true;
                if (btnCopy) btnCopy.disabled = true;
                return;
            }
            const prevVal = lastMoveTargetId || selMove.value;
            const validTarget = others.some(s => s.id === prevVal) ? prevVal : others[0].id;
            lastMoveTargetId = validTarget;
            selMove.innerHTML = others.map(s =>
                '<option value="' + escapeHtml(s.id) + '"' + (s.id === validTarget ? ' selected' : '') + '>' + escapeHtml(s.name || '시트') + '</option>'
            ).join('');
            selMove.value = validTarget;
            selMove.disabled = false;
            if (btnMove) btnMove.disabled = !hasMovable;
            if (btnCopy) btnCopy.disabled = !hasMovable;
        }

        if (addBtn && typeof cfg.onAdd === 'function') {
            addBtn.addEventListener('click', () => cfg.onAdd());
        }
        if (tabsList) {
            tabsList.addEventListener('wheel', (e) => {
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                    e.preventDefault();
                    tabsList.scrollLeft += e.deltaY;
                }
            }, { passive: false });
        }
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) closeDeleteModal();
            });
        }
        if (btnX) btnX.addEventListener('click', closeDeleteModal);
        if (btnCancel) btnCancel.addEventListener('click', closeDeleteModal);
        if (btnConfirm) {
            btnConfirm.addEventListener('click', () => {
                if (pendingDeleteId && typeof cfg.onDelete === 'function') {
                    const id = pendingDeleteId;
                    closeDeleteModal();
                    cfg.onDelete(id);
                }
            });
        }
        if (selMove) {
            selMove.addEventListener('change', (e) => {
                lastMoveTargetId = e.target.value;
            });
        }
        if (btnMove && typeof cfg.onMove === 'function') {
            btnMove.addEventListener('click', () => {
                if (selMove && selMove.value) cfg.onMove(selMove.value);
            });
        }
        if (btnCopy && typeof cfg.onCopy === 'function') {
            btnCopy.addEventListener('click', () => {
                if (selMove && selMove.value) cfg.onCopy(selMove.value);
            });
        }

        return {
            renderTabs,
            syncMoveControls,
            requestDelete,
            closeDeleteModal,
            isDeleteModalOpen: () => Boolean(pendingDeleteId),
            setLastMoveTarget: (id) => { lastMoveTargetId = id || ''; },
            getNextSheetName,
            scrollTabIntoView: (sheetId) => {
                if (!tabsList) return;
                const el = tabsList.querySelector('.sheet-tab[data-sheet-id="' + sheetId + '"]');
                if (el && typeof el.scrollIntoView === 'function') {
                    el.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
                }
            }
        };
    }

    function bindSplitResizer(opts) {
        const cfg = opts || {};
        const container = typeof cfg.container === 'string' ? $(cfg.container) : cfg.container;
        const handle = typeof cfg.handle === 'string' ? $(cfg.handle) : cfg.handle;
        if (!container || !handle) return null;
        if (handle.dataset && handle.dataset.spSplitBound === '1') return handle._spSplitCtrl || null;

        const minRatio = cfg.minRatio != null ? cfg.minRatio : 0.2;
        const maxRatio = cfg.maxRatio != null ? cfg.maxRatio : 0.8;
        const defRatio = cfg.defaultRatio != null ? cfg.defaultRatio : 0.5;
        const storageKey = cfg.storageKey || '';

        const clamp = (r) => Math.min(maxRatio, Math.max(minRatio, Number(r) || defRatio));
        let ratio = defRatio;
        if (storageKey) {
            const saved = loadJson(storageKey, null);
            if (saved && typeof saved.ratio === 'number' && Number.isFinite(saved.ratio)) {
                ratio = clamp(saved.ratio);
            }
        }

        function applyRatio(next, persist) {
            ratio = clamp(next);
            const pct = (Math.round(ratio * 1000) / 10) + '%';
            if (container.style && typeof container.style.setProperty === 'function') {
                container.style.setProperty('--split-ratio', pct);
            } else if (container.style) {
                container.style['--split-ratio'] = pct;
            }
            if (persist && storageKey) saveJson(storageKey, { ratio });
            if (typeof cfg.onResize === 'function') cfg.onResize(ratio);
        }

        let dragging = false;
        let rect = null;
        let handleW = 10;

        function onMove(e) {
            if (!dragging || !rect || !rect.width) return;
            const usable = Math.max(1, rect.width - handleW);
            const rel = (e.clientX - rect.left - handleW / 2) / usable;
            applyRatio(rel, false);
        }

        function onUp() {
            if (!dragging) return;
            dragging = false;
            handle.classList.remove('dragging');
            if (document.body) document.body.classList.remove('sp-split-dragging');
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
            applyRatio(ratio, true);
        }

        handle.addEventListener('pointerdown', (e) => {
            if (e.button !== undefined && e.button !== 0) return;
            if (e.target && typeof e.target.closest === 'function' && e.target.closest('button, input, select, textarea, a')) return;
            e.preventDefault();
            rect = container.getBoundingClientRect ? container.getBoundingClientRect() : null;
            if (!rect || !rect.width) return;
            const hRect = handle.getBoundingClientRect ? handle.getBoundingClientRect() : null;
            handleW = (hRect && hRect.width > 0 && hRect.width < rect.width) ? hRect.width : 10;
            dragging = true;
            handle.classList.add('dragging');
            if (document.body) document.body.classList.add('sp-split-dragging');
            if (typeof handle.setPointerCapture === 'function' && e.pointerId != null) {
                try { handle.setPointerCapture(e.pointerId); } catch (err) { }
            }
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
            window.addEventListener('pointercancel', onUp);
        });

        handle.addEventListener('dblclick', (e) => {
            if (e && e.target && typeof e.target.closest === 'function' && e.target.closest('button, input, select, textarea, a')) return;
            applyRatio(defRatio, true);
            showToast('분할 비율을 50:50으로 초기화했습니다.');
        });

        applyRatio(ratio, false);
        const ctrl = {
            getRatio: () => ratio,
            setRatio: (r, persist) => applyRatio(r, persist !== false),
            reset: () => applyRatio(defRatio, true)
        };
        if (handle.dataset) handle.dataset.spSplitBound = '1';
        handle._spSplitCtrl = ctrl;
        return ctrl;
    }

    function initSplitResizers() {
        if (typeof document === 'undefined' || !document.querySelectorAll) return [];
        const nodes = document.querySelectorAll('[data-split-resizer]');
        const ctrls = [];
        nodes.forEach((container) => {
            const handle = container.querySelector('.sp-split-handle');
            if (!handle) return;
            const key = container.getAttribute('data-split-key') || '';
            const minR = parseFloat(container.getAttribute('data-split-min'));
            const maxR = parseFloat(container.getAttribute('data-split-max'));
            const ctrl = bindSplitResizer({
                container,
                handle,
                storageKey: key,
                minRatio: Number.isFinite(minR) ? minR : 0.2,
                maxRatio: Number.isFinite(maxR) ? maxR : 0.8
            });
            if (ctrl) ctrls.push(ctrl);
        });
        return ctrls;
    }

    function initMaximize(opts) {
        if (typeof document === 'undefined' || !document.body) return null;
        const cfg = opts || {};
        const btn = typeof cfg.btn === 'string' ? $(cfg.btn) : (cfg.btn || $('btn-maximize'));
        if (!btn) return null;
        if (btn.dataset && btn.dataset.spMaxBound === '1') return btn._spMaxCtrl || null;

        let restoreBtn = $('sp-restore-btn');
        if (!restoreBtn) {
            restoreBtn = document.createElement('button');
            restoreBtn.type = 'button';
            restoreBtn.id = 'sp-restore-btn';
            restoreBtn.title = '이전 화면으로 복귀 (Alt+M)';
            restoreBtn.setAttribute('aria-label', '이전 화면으로 복귀');
            restoreBtn.innerHTML = iconSvg('ic-restore', 'icon-sm') + '<span>이전 화면</span>';
            document.body.appendChild(restoreBtn);
        }

        let maximized = document.body.classList.contains('sp-maximized');
        let fitTimer = null;

        function fireResize() {
            if (typeof window === 'undefined') return;
            try {
                if (typeof Event === 'function') window.dispatchEvent(new Event('resize'));
            } catch (e) { }
        }

        function triggerAutoFit() {
            const fitBtn = $(cfg.fitBtnId || 'btn-fit');
            if (!fitBtn || fitBtn.disabled) return;
            if (fitBtn.dataset) fitBtn.dataset.spAutoFit = '1';
            try {
                fitBtn.click();
            } finally {
                if (fitBtn.dataset) delete fitBtn.dataset.spAutoFit;
            }
        }

        function notifyResize(shouldFit) {
            if (typeof window === 'undefined') return;
            if (fitTimer) {
                clearTimeout(fitTimer);
                fitTimer = null;
            }
            if (typeof requestAnimationFrame === 'function') requestAnimationFrame(fireResize);
            else fireResize();
            fitTimer = setTimeout(() => {
                fitTimer = null;
                fireResize();
                if (shouldFit) triggerAutoFit();
            }, 45);
        }

        function setMaximized(next, setOpts) {
            const o = setOpts || {};
            const target = Boolean(next);
            if (target === maximized && !o.force) return maximized;
            maximized = target;
            document.body.classList.toggle('sp-maximized', maximized);
            btn.classList.toggle('active-toggle', maximized);
            btn.setAttribute('aria-pressed', maximized ? 'true' : 'false');
            if (!o.skipPost && typeof window !== 'undefined' && window.parent && window.parent !== window) {
                try {
                    window.parent.postMessage({ type: 'sp-maximize-sync', maximized }, '*');
                } catch (e) { }
            }
            notifyResize(cfg.autoFit !== false);
            if (typeof cfg.onChange === 'function') cfg.onChange(maximized);
            if (!o.silent) {
                showToast(maximized ? '최대화 모드 (상단 탭 또는 Alt+M으로 복귀)' : '이전 화면으로 복귀했습니다.');
            }
            return maximized;
        }

        function toggle(setOpts) {
            return setMaximized(!maximized, setOpts);
        }

        btn.addEventListener('click', () => toggle());
        restoreBtn.addEventListener('click', () => setMaximized(false));

        if (typeof window !== 'undefined') {
            window.addEventListener('keydown', (e) => {
                if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
                if (String(e.key || '').toLowerCase() !== 'm') return;
                const active = document.activeElement;
                const tag = active ? active.tagName : '';
                if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (active && active.isContentEditable)) return;
                e.preventDefault();
                toggle();
            });
            window.addEventListener('message', (e) => {
                const msg = e && e.data;
                if (msg && msg.type === 'sp-maximize-reset') {
                    setMaximized(false, { silent: true, skipPost: true });
                }
            });
        }

        const ctrl = {
            setMaximized,
            toggle,
            isMaximized: () => maximized
        };
        if (btn.dataset) btn.dataset.spMaxBound = '1';
        btn._spMaxCtrl = ctrl;
        return ctrl;
    }

    function initHeaderToggle(opts) {
        if (typeof document === 'undefined' || !document.body) return null;
        const cfg = opts || {};
        const header = typeof cfg.header === 'string'
            ? $(cfg.header)
            : (cfg.header || document.querySelector('body > header'));
        if (!header || !header.parentNode) return null;

        let wrap = document.querySelector('.sp-header-handle-wrap');
        let handleBtn = $('sp-header-handle');
        if (handleBtn && handleBtn.dataset && handleBtn.dataset.spHeaderBound === '1') {
            return handleBtn._spHeaderCtrl || null;
        }
        if (!wrap) {
            wrap = document.createElement('div');
            wrap.className = 'sp-header-handle-wrap';
            handleBtn = document.createElement('button');
            handleBtn.type = 'button';
            handleBtn.id = 'sp-header-handle';
            handleBtn.className = 'sp-header-handle';
            handleBtn.innerHTML = '<span class="sp-header-handle-chevron" aria-hidden="true">&#8249;</span>';
            wrap.appendChild(handleBtn);
            header.parentNode.insertBefore(wrap, header.nextSibling || null);
        } else if (!handleBtn) {
            handleBtn = wrap.querySelector('button');
        }
        if (!handleBtn) return null;

        let collapsed = document.body.classList.contains('sp-header-collapsed');

        function fireResize() {
            if (typeof window === 'undefined') return;
            try {
                if (typeof Event === 'function') window.dispatchEvent(new Event('resize'));
            } catch (e) { }
        }

        function syncUI() {
            const label = collapsed ? '상단 메뉴 펼치기 (Alt+H)' : '상단 메뉴 접기 (Alt+H)';
            document.body.classList.toggle('sp-header-collapsed', collapsed);
            wrap.classList.toggle('is-collapsed', collapsed);
            handleBtn.title = label;
            handleBtn.setAttribute('aria-label', collapsed ? '상단 메뉴 펼치기' : '상단 메뉴 접기');
            handleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        }

        function setCollapsed(next, setOpts) {
            const o = setOpts || {};
            const target = Boolean(next);
            if (target === collapsed && !o.force) return collapsed;
            collapsed = target;
            syncUI();
            if (typeof requestAnimationFrame === 'function') requestAnimationFrame(fireResize);
            else fireResize();
            setTimeout(fireResize, 30);
            if (typeof cfg.onChange === 'function') cfg.onChange(collapsed);
            return collapsed;
        }

        function toggle() {
            return setCollapsed(!collapsed);
        }

        handleBtn.addEventListener('click', toggle);
        if (typeof window !== 'undefined') {
            window.addEventListener('keydown', (e) => {
                if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
                if (String(e.key || '').toLowerCase() !== 'h') return;
                if (document.body.classList.contains('sp-maximized')) return;
                const active = document.activeElement;
                const tag = active ? active.tagName : '';
                if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (active && active.isContentEditable)) return;
                e.preventDefault();
                toggle();
            });
        }

        syncUI();
        const ctrl = {
            setCollapsed,
            toggle,
            isCollapsed: () => collapsed
        };
        if (handleBtn.dataset) handleBtn.dataset.spHeaderBound = '1';
        handleBtn._spHeaderCtrl = ctrl;
        return ctrl;
    }

    function autoInit() {
        injectIcons();
        injectAppMeta();
        initHeaderToggle();
        initMaximize();
        initSplitResizers();
    }

    if (typeof document !== 'undefined') {
        if (document.body) autoInit();
        else document.addEventListener('DOMContentLoaded', autoInit);
    }

    global.SPCommon = {
        $,
        escapeHtml,
        escapeXml,
        sanitizeFilename,
        parseTsv,
        parseCsv,
        iconSvg,
        injectIcons,
        injectAppMeta,
        showToast,
        copyText,
        downloadBlob,
        downloadText,
        exportSvgToPng,
        loadJson,
        saveJson,
        createKvStore,
        initTheme,
        initHeaderToggle,
        initMaximize,
        initSplitResizers,
        bindInspectorToggle,
        bindSplitResizer,
        bindConfirmReset,
        bindFileOpen,
        bindFileDrop,
        createLineGutter,
        createHistoryManager,
        createViewportController,
        createSheetTabsUI,
        computeCollisionOffset,
        PRESET_COLORS,
        parseHexRgb,
        hexToRgba,
        getReadableStrokeColor,
        measureTextUnits,
        wrapTextByUnits,
        getContrastText,
        derivePastelBg,
        deriveDarkTintBg,
        renderColorPalette,
        bindColorPalette,
        SYNTAX_LANGUAGES,
        SYNTAX_THEMES,
        highlightCode
    };
})(typeof window !== 'undefined' ? window : globalThis);
