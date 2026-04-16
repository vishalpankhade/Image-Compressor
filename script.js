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

// Quality UI
const qualitySlider = document.getElementById("quality");
const qualityValue = document.getElementById("qualityValue");

qualitySlider.addEventListener("input", () => {
  qualityValue.innerText = qualitySlider.value + "%";
});

// Compress all
document.getElementById("compressBtn").addEventListener("click", async () => {
  const zip = new JSZip();
  const progressBar = document.getElementById("progressBar");
  const status = document.getElementById("status");

  const quality = parseFloat(qualitySlider.value) / 100;
  const format = document.querySelector('input[name="format"]:checked').value;

  const batchSize = 10;

  for (let i = 0; i < filesArray.length; i += batchSize) {
    const batch = filesArray.slice(i, i + batchSize);

    await Promise.all(
      batch.map(async (file, index) => {
        const compressed = await imageCompression(file, {
          initialQuality: quality,
          useWebWorker: true,
          fileType: format,
        });

        const extension = format.split("/")[1];
        const newName = file.name.split(".")[0] + "." + extension;

        zip.file(newName, compressed);

        const progress = Math.round(
          ((i + index + 1) / filesArray.length) * 100,
        );
        progressBar.value = progress;
        status.innerText = `Processing ${i + index + 1}/${filesArray.length}`;
      }),
    );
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

  const compressed = await imageCompression(file, {
    initialQuality: parseFloat(qualitySlider.value),
    useWebWorker: true,
    fileType: document.getElementById("format").value,
  });

  const link = document.createElement("a");
  link.href = URL.createObjectURL(compressed);
  const extension = document
    .querySelector('input[name="format"]:checked')
    .value.split("/")[1];
  link.download = file.name.split(".")[0] + "." + extension;

  link.click();
}
