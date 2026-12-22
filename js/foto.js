/* =========================================================================
   FOTO DO ROSTO
   ========================================================================= */
const photoBtn = document.getElementById("photoBtn");
const removePhotoBtn = document.getElementById("removePhoto");
const previewImg = document.getElementById("previewImg");
const fileInput = document.getElementById("faceUpload");

function showPhotoUI(dataUrl) {
    if (dataUrl) {
        previewImg.src = dataUrl;
        photoBtn.classList.add('has-photo');
        removePhotoBtn.style.display = 'block';
    } else {
        photoBtn.classList.remove('has-photo');
        removePhotoBtn.style.display = 'none';
    }
}

photoBtn.onclick = () => fileInput.click();

const savedFace = localStorage.getItem(K("face"));
if (savedFace) {
    const img = new Image();
    img.onload = () => {
        faceImage = img;
        showPhotoUI(savedFace);
    };
    img.src = savedFace;
}

fileInput.addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
            // reamostra para 128px: economiza espaço no localStorage
            // e deixa a foto nítida no tamanho em que é desenhada
            const size = 128;
            const c = document.createElement('canvas');
            c.width = c.height = size;
            const cc = c.getContext('2d');
            const side = Math.min(img.width, img.height);
            cc.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
            const data = c.toDataURL('image/jpeg', 0.85);

            try { localStorage.setItem(K("face"), data); } catch (err) {}
            const finalImg = new Image();
            finalImg.onload = () => {
                faceImage = finalImg;
                showPhotoUI(data);
                toast('📷 Foto aplicada no Dino');
            };
            finalImg.src = data;
        };
        img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
});

removePhotoBtn.onclick = () => {
    faceImage = null;
    localStorage.removeItem(K("face"));
    showPhotoUI(null);
    fileInput.value = "";
};

