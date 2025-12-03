document.addEventListener('DOMContentLoaded', function () {
    const API_URL = 'http://127.0.0.1:5001';

    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            document.querySelector(this.getAttribute('href')).scrollIntoView({
                behavior: 'smooth'
            });
        });
    });

    // File upload interaction
    const fileUploadArea = document.querySelector('.file-upload-area');
    const fileInput = document.getElementById('file-input');
    const fileNameDisplay = document.getElementById('file-name');
    const targetSelect = document.getElementById('target-col-select');
    const modelInput = document.getElementById('model-input');
    const modelStatus = document.getElementById('model-status');

    if (fileUploadArea && fileInput) {
        fileUploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            fileUploadArea.classList.add('border-purple-500', 'bg-gray-800');
        });

        fileUploadArea.addEventListener('dragleave', () => {
            fileUploadArea.classList.remove('border-purple-500', 'bg-gray-800');
        });

        fileUploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            fileUploadArea.classList.remove('border-purple-500', 'bg-gray-800');
            if (e.dataTransfer.files.length) {
                fileInput.files = e.dataTransfer.files;
                handleFileUpload(fileInput.files[0]);
            }
        });

        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length) {
                handleFileUpload(e.target.files[0]);
            }
        });
    }

    if (modelInput) {
        modelInput.addEventListener('change', (e) => {
            if (e.target.files.length) {
                handleModelUpload(e.target.files[0]);
            }
        });
    }

    function handleFileUpload(file) {
        if (!file.name.endsWith('.csv')) {
            alert('Please upload a CSV file.');
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        fileNameDisplay.textContent = 'Uploading...';

        fetch(`${API_URL}/upload`, {
            method: 'POST',
            body: formData
        })
            .then(response => response.json())
            .then(data => {
                if (data.error) {
                    alert('Error: ' + data.error);
                    fileNameDisplay.textContent = '';
                } else {
                    fileNameDisplay.textContent = `✓ Uploaded: ${file.name}`;
                    if (data.columns) {
                        populateTargetSelect(data.columns);
                        updatePreviewTable(data.columns, data.preview);
                    }
                    if (data.rows) {
                        document.getElementById('instance-slider').max = data.rows - 1;
                    }
                }
            })
            .catch(error => {
                console.error('Error:', error);
                fileNameDisplay.textContent = 'Upload failed';
            });
    }

    function handleModelUpload(file) {
        if (!file.name.endsWith('.pkl')) {
            alert('Please upload a .pkl model file.');
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        modelStatus.innerHTML = 'Status: <span class="text-yellow-500">Uploading model...</span>';

        fetch(`${API_URL}/upload`, {
            method: 'POST',
            body: formData
        })
            .then(response => response.json())
            .then(data => {
                if (data.error) {
                    alert('Error: ' + data.error);
                    modelStatus.innerHTML = 'Status: <span class="text-red-500">Upload failed</span>';
                } else {
                    modelStatus.innerHTML = `Status: <span class="text-green-500">Model Loaded (${data.type})</span>`;
                    alert(data.message);
                }
            })
            .catch(error => {
                console.error('Error:', error);
                modelStatus.innerHTML = 'Status: <span class="text-red-500">Upload failed</span>';
            });
    }

    function populateTargetSelect(columns) {
        targetSelect.innerHTML = '<option>Select target column</option>';
        columns.forEach(col => {
            const option = document.createElement('option');
            option.value = col;
            option.textContent = col;
            targetSelect.appendChild(option);
        });
    }

    function updatePreviewTable(columns, preview) {
        const table = document.querySelector('.preview-table table');
        if (!table) return;

        // Update thead
        const thead = table.querySelector('thead tr');
        thead.innerHTML = '';
        columns.forEach(col => {
            const th = document.createElement('th');
            th.className = 'px-4 py-2 text-left';
            th.textContent = col;
            thead.appendChild(th);
        });

        // Update tbody
        const tbody = table.querySelector('tbody');
        tbody.innerHTML = '';
        if (preview && preview.length > 0) {
            preview.forEach(row => {
                const tr = document.createElement('tr');
                tr.className = 'border-b border-gray-700';
                columns.forEach(col => {
                    const td = document.createElement('td');
                    td.className = 'px-4 py-2';
                    td.textContent = row[col] !== undefined ? row[col] : '';
                    tr.appendChild(td);
                });
                tbody.appendChild(tr);
            });
        }
    }

    // Train Model
    const trainBtn = document.getElementById('train-btn');
    if (trainBtn) {
        trainBtn.addEventListener('click', () => {
            const targetCol = targetSelect.value;
            if (targetCol === 'Select target column') {
                alert('Please select a target column first.');
                return;
            }

            trainBtn.innerHTML = '<i data-feather="loader" class="mr-2 animate-spin"></i> Training...';
            modelStatus.innerHTML = 'Status: <span class="text-yellow-500">Training model...</span>';

            fetch(`${API_URL}/train`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ target_col: targetCol }),
            })
                .then(response => response.json())
                .then(data => {
                    trainBtn.innerHTML = '<i data-feather="activity" class="mr-2"></i> Train Model';
                    feather.replace();

                    if (data.error) {
                        alert('Error: ' + data.error);
                        modelStatus.innerHTML = 'Status: <span class="text-red-500">Training failed</span>';
                    } else {
                        alert(data.message);
                        document.getElementById('model-accuracy').textContent = data.accuracy;
                        document.getElementById('model-accuracy-bar').style.width = data.accuracy;
                        modelStatus.innerHTML = `Status: <span class="text-green-500">Model Trained (${data.model_type})</span>`;
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    trainBtn.innerHTML = '<i data-feather="activity" class="mr-2"></i> Train Model';
                    modelStatus.innerHTML = 'Status: <span class="text-red-500">Training failed</span>';
                    feather.replace();
                });
        });
    }

    // Explain Instance
    const instanceSlider = document.getElementById('instance-slider');
    const instanceValue = document.getElementById('instance-value');

    if (instanceSlider) {
        instanceSlider.addEventListener('input', () => {
            instanceValue.textContent = `#${instanceSlider.value}`;
        });

        instanceSlider.addEventListener('change', () => {
            const index = instanceSlider.value;
            fetchExplanation(index);
        });
    }

    function fetchExplanation(index) {
        const shapPlot = document.getElementById('shap-plot');
        const limePlot = document.getElementById('lime-plot');

        // Show loading state
        shapPlot.innerHTML = '<p class="text-gray-400 animate-pulse">Generating SHAP...</p>';
        limePlot.innerHTML = '<p class="text-gray-400 animate-pulse">Generating LIME...</p>';

        fetch(`${API_URL}/explain`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ index: parseInt(index) }),
        })
            .then(response => response.json())
            .then(data => {
                if (data.error) {
                    shapPlot.innerHTML = `<p class="text-red-400">Error: ${data.error}</p>`;
                    limePlot.innerHTML = `<p class="text-red-400">Error: ${data.error}</p>`;
                } else {
                    // Update Prediction Summary
                    document.getElementById('pred-class').textContent = data.prediction;
                    document.getElementById('pred-conf').textContent = data.confidence;
                    document.getElementById('true-class').textContent = data.true_value;

                    // Update Plots
                    shapPlot.innerHTML = `<img src="${data.shap_image}" class="w-full h-auto object-contain" alt="SHAP Plot">`;
                    limePlot.innerHTML = `<img src="${data.lime_image}" class="w-full h-auto object-contain" alt="LIME Plot">`;
                }
            })
            .catch(error => {
                console.error('Error:', error);
                shapPlot.innerHTML = '<p class="text-red-400">Failed to load</p>';
                limePlot.innerHTML = '<p class="text-red-400">Failed to load</p>';
            });
    }

    // Export functionality
    function setupExportButtons() {
        const exportButtons = document.querySelectorAll('[data-feather="download"]');
        exportButtons.forEach((btn, index) => {
            const exportBtn = btn.closest('button');
            if (exportBtn) {
                exportBtn.addEventListener('click', () => {
                    const plotId = index === 0 ? 'shap-plot' : 'lime-plot';
                    const plotName = index === 0 ? 'SHAP' : 'LIME';
                    const plotElement = document.getElementById(plotId);
                    const img = plotElement ? plotElement.querySelector('img') : null;

                    if (img && img.src) {
                        // Create a temporary link to download
                        const link = document.createElement('a');
                        link.href = img.src;
                        link.download = `${plotName}_explanation_instance_${instanceSlider.value}.png`;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                    } else {
                        alert(`No ${plotName} visualization to export. Please generate explanations first.`);
                    }
                });
            }
        });
    }

    // Setup export buttons after icons are replaced
    setTimeout(setupExportButtons, 500);
});