const dropZone = document.getElementById("dropZone");
const input = document.getElementById("fileInput");
const imageList = document.getElementById("imageList");

let filesArray = [];

// Drag & Drop
dropZone.addEventListener("click", () => input.click());

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.style.background = "#e8f4f8";
});

dropZone.addEventListener("dragleave", () => {
  dropZone.style.background = "white";
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  input.files = e.dataTransfer.files;
  handleFiles(input.files);
});

// File input
input.addEventListener("change", () => handleFiles(input.files));

function handleFiles(files) {
  filesArray = Array.from(files);
  document.getElementById("imageCount").innerText =
    filesArray.length + " images uploaded";
  renderImages();
}

// Render images
function renderImages() {
  imageList.innerHTML = "";

  filesArray.forEach((file, index) => {
    const div = document.createElement("div");
    div.className = "image-item";

    const left = document.createElement("div");
    left.className = "image-left";

    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);

    const name = document.createElement("span");
    name.innerText = file.name;

    left.appendChild(img);
    left.appendChild(name);

    const downloadBtn = document.createElement("button");
    downloadBtn.innerText = "Download";
    downloadBtn.className = "download-btn";

    downloadBtn.onclick = () => downloadSingle(index);

    div.appendChild(left);
    div.appendChild(downloadBtn);
    imageList.appendChild(div);
  });
}

async function compressToTarget(file, targetKB) {
  let quality = 0.9;
  let compressed;

  while (quality > 0.1) {
    compressed = await imageCompression(file, {
      initialQuality: quality,
      useWebWorker: true,
      fileType: "image/jpeg",
      maxWidthOrHeight: 1920, // very important
    });

    const sizeKB = compressed.size / 1024;

    if (sizeKB <= targetKB) {
      return compressed;
    }

    quality -= 0.1;
  }

  return compressed; // best possible
}

// Compress all

document.getElementById("compressBtn").addEventListener("click", async () => {
  const targetKB = parseInt(document.getElementById("targetSize").value);
  const zip = new JSZip();
  const progressBar = document.getElementById("progressBar");
  const status = document.getElementById("status");

  const batchSize = 10;
  const concurrency = 2;

  let processed = 0;

  for (let i = 0; i < filesArray.length; i += batchSize) {
    const batch = filesArray.slice(i, i + batchSize);

    for (let j = 0; j < batch.length; j += concurrency) {
      const smallBatch = batch.slice(j, j + concurrency);

      await Promise.all(
        smallBatch.map(async (file) => {
          try {
            const compressed = await compressToTarget(file, targetKB);

            const newName = file.name.split(".")[0] + ".jpg";
            zip.file(newName, compressed);
          } catch (err) {
            console.error("Failed:", file.name);
          }

          // Progress update
          processed++;
          const progress = Math.round((processed / filesArray.length) * 100);
          progressBar.value = progress;
          status.innerText = `Processing ${processed}/${filesArray.length}`;
        }),
      );
    }
  }

  const blob = await zip.generateAsync({ type: "blob" });

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "compressed_images.zip";
  link.click();

  status.innerText = "Done!";
});

// Download single image
async function downloadSingle(index) {
  const file = filesArray[index];

  const targetKB = parseInt(document.getElementById("targetSize").value);
  const compressed = await compressToTarget(file, targetKB);

  const link = document.createElement("a");
  link.href = URL.createObjectURL(compressed);
  const extension = "jpg";

  link.download = file.name.split(".")[0] + "." + extension;

  link.click();
}
