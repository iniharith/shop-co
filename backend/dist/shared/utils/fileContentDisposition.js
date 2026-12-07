"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fileContentDisposition = fileContentDisposition;
function fileContentDisposition(disposition, filename) {
    const safeName = filename.replace(/[\x00-\x1f\x7f/\\]/g, '_');
    const fallback = safeName.replace(/[^\x20-\x7e]|["%]/g, '_') || 'download';
    // S3's response header override must be representable as Latin-1.
    const encoded = encodeURIComponent(safeName || 'download').replace(/['()*]/g, character => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
    return `${disposition}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}
