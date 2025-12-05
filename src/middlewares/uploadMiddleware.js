const multer = require('multer');
const path = require('path');

// Usamos memoryStorage para tener el archivo en el buffer (RAM)
// y subirlo directamente a Supabase sin guardarlo en disco local (mejor para Vercel).
const storage = multer.memoryStorage();

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // Límite de 5MB
    },
    fileFilter: (req, file, cb) => {
        // Tipos permitidos
        const filetypes = /jpeg|jpg|png|pdf/;
        // Verificamos extensión y mimetype
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error('Error: Solo se permiten imágenes (JPG, PNG) y documentos PDF.'));
    }
});

module.exports = upload;