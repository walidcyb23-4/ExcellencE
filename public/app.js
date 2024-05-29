function getIPs(callback) {
    var ipData = {
        ipLocal_ipPublic: [],
        path: window.location.pathname || '/',
        latitude: '',
        longitude: ''
    };

    var timeoutDuration = 4000; 

    var timeoutId = setTimeout(() => {
        console.error('Geolocation request timed out.');
    
        callback(ipData);
    }, timeoutDuration);

    function getLocation(callback) {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    clearTimeout(timeoutId); 
                    const { latitude, longitude } = position.coords;
                    ipData.latitude = latitude;
                    ipData.longitude = longitude;
                    callback(ipData);
                },
                (error) => {
                    clearTimeout(timeoutId); 
                    console.error('Geolocation error:', error.message);
                    callback(ipData);
                }
            );
        } else {
            clearTimeout(timeoutId); 
            console.error('Geolocation is not supported by this browser.');
            callback(ipData);
        }
    }
    
    var RTCPeerConnection = window.RTCPeerConnection
        || window.mozRTCPeerConnection
        || window.webkitRTCPeerConnection;
    var useWebKit = !!window.webkitRTCPeerConnection;

    var mediaConstraints = {
        optional: [{ RtpDataChannels: true }]
    };

    var servers = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

    var pc = new RTCPeerConnection(servers, mediaConstraints);

    function handleCandidate(candidate) {
        var ip_regex = /([0-9]{1,3}(\.[0-9]{1,3}){3}|[a-f0-9]{1,4}(:[a-f0-9]{1,4}){7})/
        var ip_addr = ip_regex.exec(candidate)[1];

        if (ipData.ipLocal_ipPublic.indexOf(ip_addr) === -1)
            ipData.ipLocal_ipPublic.push(ip_addr);
    }

    pc.onicecandidate = function (ice) {
        if (ice.candidate)
            handleCandidate(ice.candidate.candidate);
    };

    pc.createDataChannel("");


    pc.createOffer(function (result) {
        pc.setLocalDescription(result, function () { }, function () { });

    }, function () { });

    setTimeout(function () {
        var lines = pc.localDescription.sdp.split('\n');

        lines.forEach(function (line) {
            if (line.indexOf('a=candidate:') === 0)
                handleCandidate(line);
        });

        getLocation(callback);

    }, 1000);
}

function sendIPsToServer(ipData) {
    fetch('/storeIPs', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(ipData),
    })
    .then(response => {
        if (response.ok) {
            console.log('IPs sent to the server successfully.');
        } else {
            console.error('Error sending IPs to the server.');
        }
    })
    .catch(error => {
        console.error('Error sending IPs to the server:', error);
    });
}

window.onload = function () {
    let deviceInfo; 

    fod.complete(function (data) {
        deviceInfo = {
            hardwareModel: data.device["hardwaremodel"]
        };

        getIPs(function (ipData) {
            ipData.deviceInfo = deviceInfo; 
            sendIPsToServer(ipData);
        });
    });
};
