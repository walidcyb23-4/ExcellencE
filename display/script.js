function authenticate() {
    const passwordInput = document.getElementById('passwordInput');
    const password = passwordInput.value;

    fetch('/authenticate', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
    })
    .then(response => {
        if (response.ok) {
           
            fetchJSONData();
            document.querySelector('.signin').style.display = 'none'; 
        } else {
            console.error('Authentication failed');
            alert('Authentication failed. Please try again.');
        }
    })
    .catch(error => {
        console.error('Error during authentication:', error);
    });
}


function togglePasswordVisibility() {
    const passwordInput = document.getElementById('passwordInput');
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
    } else {
        passwordInput.type = 'password'; 
    }
}

function fetchJSONData() {
    fetch('/getIPs')
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.json();
        })
        .then(data => {
            if (Array.isArray(data) && data.length > 0) {
                const tableContainer = document.getElementById('tableContainer');
                tableContainer.innerHTML = ''; 
               
                const table = document.createElement('table');
                table.classList.add('data-table');

                const thead = document.createElement('thead');
                const headerRow = document.createElement('tr');
                const headers = Object.keys(data[0]); 

                headers.forEach(headerText => {
                    const th = document.createElement('th');
                    th.textContent = headerText;
                    headerRow.appendChild(th);
                });
                thead.appendChild(headerRow);
                table.appendChild(thead);

                const tbody = document.createElement('tbody');

                data.forEach(fileData => {
                    const dataRow = document.createElement('tr');
                    headers.forEach(header => {
                        const td = document.createElement('td');

                        if (header === 'deviceInfo') {
                            
                            const arrayDataContainer = document.createElement('div');

                            const deviceInfoArray = Object.entries(fileData[header]);

                            deviceInfoArray.forEach(([key, value]) => {
                                const span = document.createElement('span');
                                span.textContent = `${key}: ${value}`;
                                arrayDataContainer.appendChild(span);

                                const br = document.createElement('br');
                                arrayDataContainer.appendChild(br);
                            });

                            td.appendChild(arrayDataContainer);
                        } else if (header === 'ipLocal_ipPublic') {
                            
                            const arrayDataContainer = document.createElement('div');

                            fileData[header].forEach(localIP => {
                                const span = document.createElement('span');
                                span.textContent = localIP;
                                arrayDataContainer.appendChild(span);

                                const hr = document.createElement('hr');
                                arrayDataContainer.appendChild(hr);
                            });

                            td.appendChild(arrayDataContainer);
                        } else {
                            td.textContent = fileData[header];
                        }
                        dataRow.appendChild(td);
                    });
                    tbody.appendChild(dataRow);
                });

                table.appendChild(tbody);

                tableContainer.appendChild(table);
            } else {
                console.error('No data to display.');
            }
        })
        .catch(error => {
            console.error('Error fetching JSON data:', error);
        });
}

setInterval(function() {
    location.reload();
}, 60000);