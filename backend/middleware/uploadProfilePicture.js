const multer = require('multer');

const maxPictureSize = 2 * 1024 * 1024;
const imageTypes = {
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp'
};

const parseUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        // Enforce the inclusive 2 MiB limit against the received file below.
        fileSize: maxPictureSize + 1,
        files: 1,
        fields: 7,
        fieldNameSize: 32,
        fieldSize: 1024,
        fieldNestingDepth: 1,
        fieldArrayIndexLimit: 0
    }
}).single('profile_picture');

const pngSignature = Buffer.from('89504e470d0a1a0a', 'hex');
const pngEnd = Buffer.from('0000000049454e44ae426082', 'hex');

function isPng(buffer) {
    if (buffer.length < 58 ||
        !buffer.subarray(0, 8).equals(pngSignature) ||
        buffer.readUInt32BE(8) !== 13 ||
        buffer.toString('latin1', 12, 16) !== 'IHDR' ||
        buffer.readUInt32BE(16) === 0 ||
        buffer.readUInt32BE(20) === 0 ||
        !buffer.subarray(-12).equals(pngEnd)) {
        return false;
    }

    let hasImageData = false;
    let offset = 33; // Skip the signature and IHDR chunk.
    const end = buffer.length - 12;
    while (offset + 12 <= end) {
        const size = buffer.readUInt32BE(offset);
        if (size > 0 && buffer.toString('latin1', offset + 4, offset + 8) === 'IDAT') {
            hasImageData = true;
        }
        offset += size + 12;
    }
    return hasImageData && offset === end;
}

function isJpeg(buffer) {
    const end = buffer.length - 2;
    if (buffer.length < 12 || buffer.readUInt16BE(0) !== 0xffd8 ||
        buffer.readUInt16BE(end) !== 0xffd9) {
        return false;
    }

    let hasFrame = false;
    let offset = 2;
    while (offset < end && buffer[offset] === 0xff) {
        while (offset < end && buffer[offset] === 0xff) {
            offset += 1;
        }
        const marker = buffer[offset++];
        if (offset + 2 > end) {
            return false;
        }

        const size = buffer.readUInt16BE(offset);
        if (size < 2 || offset + size > end) {
            return false;
        }
        if (marker === 0xda) {
            return hasFrame && size >= 6 && offset + size < end;
        }

        const isFrameMarker = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
        if (isFrameMarker && size >= 8 && buffer.readUInt16BE(offset + 3) > 0 &&
            buffer.readUInt16BE(offset + 5) > 0) {
            hasFrame = true;
        }
        offset += size;
    }
    return false;
}

function isWebp(buffer) {
    if (buffer.length < 26 ||
        buffer.toString('latin1', 0, 4) !== 'RIFF' ||
        buffer.readUInt32LE(4) !== buffer.length - 8 ||
        buffer.toString('latin1', 8, 12) !== 'WEBP') {
        return false;
    }

    // WebP metadata can precede the actual image or animation frame.
    return hasWebpImage(buffer, 12, buffer.length, true);
}

function hasWebpImage(buffer, start, end, allowAnimation) {
    let hasImage = false;
    let offset = start;
    while (offset + 8 <= end) {
        const type = buffer.toString('latin1', offset, offset + 4);
        const size = buffer.readUInt32LE(offset + 4);
        const data = offset + 8;
        const next = data + size + (size % 2);
        if (next > end) {
            return false;
        }

        if ((type === 'VP8 ' && size >= 10 &&
            buffer[data + 3] === 0x9d && buffer[data + 4] === 0x01 && buffer[data + 5] === 0x2a) ||
            (type === 'VP8L' && size >= 5 && buffer[data] === 0x2f) ||
            (allowAnimation && type === 'ANMF' && size > 24 &&
                hasWebpImage(buffer, data + 16, data + size, false))) {
            hasImage = true;
        }
        offset = next;
    }
    return hasImage && offset === end;
}

const imageChecks = { jpg: isJpeg, png: isPng, webp: isWebp };

function uploadProfilePicture(req, res, next) {
    if (!req.is('multipart/form-data')) {
        return next();
    }

    parseUpload(req, res, (error) => {
        if (error?.code === 'LIMIT_FILE_SIZE' || req.file?.size > maxPictureSize) {
            return res.status(413).json({ message: 'Profile picture must be 2 MiB or smaller' });
        }

        if (error) {
            const message = ['LIMIT_FILE_COUNT', 'LIMIT_UNEXPECTED_FILE'].includes(error.code)
                ? 'Send at most one file in the profile_picture field'
                : 'Invalid multipart employee form';
            return res.status(400).json({ message });
        }

        if (req.file) {
            const extension = Object.keys(imageTypes).find((type) => imageTypes[type] === req.file.mimetype);
            if (!extension || !imageChecks[extension](req.file.buffer)) {
                return res.status(400).json({ message: 'Profile picture must be a valid JPEG, PNG, or WebP image' });
            }
            req.file.pictureExtension = extension;
        }

        return next();
    });
}

module.exports = uploadProfilePicture;
