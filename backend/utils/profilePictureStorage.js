const { randomUUID } = require('node:crypto');
const { mkdir, unlink, writeFile } = require('node:fs/promises');
const path = require('node:path');

const uploadsDirectory = path.join(__dirname, '..', 'uploads');
const picturePathPattern = /^\/uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

function isProfilePicturePath(picturePath) {
    return typeof picturePath === 'string' && picturePathPattern.test(picturePath);
}

async function removeProfilePicture(picturePath) {
    if (!isProfilePicturePath(picturePath)) {
        return;
    }

    try {
        await unlink(path.join(uploadsDirectory, path.basename(picturePath)));
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Could not remove an employee profile picture');
        }
    }
}

async function saveProfilePicture(file) {
    const name = randomUUID() + '.' + file.pictureExtension;
    const picturePath = '/uploads/' + name;
    await mkdir(uploadsDirectory, { recursive: true });

    try {
        await writeFile(path.join(uploadsDirectory, name), file.buffer, { flag: 'wx' });
        return picturePath;
    } catch (error) {
        if (error.code !== 'EEXIST') {
            await removeProfilePicture(picturePath);
        }
        throw error;
    }
}

module.exports = { uploadsDirectory, isProfilePicturePath, saveProfilePicture, removeProfilePicture };
