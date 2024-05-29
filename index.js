const express = require('express');
const fs = require('fs');
const fsp = require('fs').promises;
const ejs = require('ejs');
const path = require('path');
const bodyParser = require('body-parser');
const dotenv = require('dotenv');
const { MongoClient } = require('mongodb');

const app = express();
dotenv.config();

const uri = process.env.DB_URI;
const PORT = process.env.port || 3000;
const PASSWORD = process.env.password; 

app.engine('html', ejs.renderFile);
app.set('view engine', 'html');
app.set('views', path.join(__dirname, 'public'));

app.use(express.static('public'));
app.use(express.static('display'));
app.use(express.static('update'));
app.use(express.urlencoded({ extended: true }));

let dynamicOGImageURL = 'https://e1.pxfuel.com/desktop-wallpaper/390/793/desktop-wallpaper-instagram-insta-logo.jpg';

app.use(bodyParser.json());


app.post('/authenticate', (req, res) => {
    const { password } = req.body;
    if (password === PASSWORD) {
        res.status(200).json({ message: 'Authentication successful' });
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
});

app.get('/display', (req, res) => {
    res.sendFile(path.join(__dirname, 'display/display.html'));
});

app.get('/getIPs', async (req, res) => {
    let client;  
    try {
        client = new MongoClient(uri, { useNewUrlParser: true, useUnifiedTopology: true });
        await client.connect();

        const database = client.db('data');
        const collection = database.collection('ipData');

        const dataFromMongoDB = await collection.find({}, { projection: { _id: 0 } }).toArray();

        const dataDir = path.join(__dirname, 'DATA');
        const files = fs.readdirSync(dataDir);

        files.sort((a, b) => {
            const fileA = fs.statSync(path.join(dataDir, a));
            const fileB = fs.statSync(path.join(dataDir, b));
            return fileB.mtimeMs - fileA.mtimeMs;
        });

        const timestampsFromFile = files.map(file => {
            const filePath = path.join(dataDir, file);
            const jsonData = fs.readFileSync(filePath, 'utf8');
            return JSON.parse(jsonData).timestamp;
        });

        const duplicates = await collection.distinct('timestamp', { timestamp: { $in: timestampsFromFile } });

        const nonDuplicateFiles = files
            .filter(file => !duplicates.includes(JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8')).timestamp))
            .map(file => {
                const filePath = path.join(dataDir, file);
                const jsonData = fs.readFileSync(filePath, 'utf8');
                return JSON.parse(jsonData);
            });

        const mergedData = [...dataFromMongoDB, ...nonDuplicateFiles];

        mergedData.sort((a, b) => b.timestamp - a.timestamp);

        res.status(200).json(mergedData);
    } catch (error) {
        console.error('Error retrieving IP data:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        if (client) {
            await client.close();
        }
    }
});

const ipDataSchema = {
    timestamp: Number, 
    Contact_Timing: String, 
    ipLocal_ipPublic: [String],
    deviceInfo: {Object},
    path: String,
};

app.post('/storeIPs', async (req, res) => {
    const ipData = req.body;

    try {
        const timestamp = Date.now();
        const filename = `${timestamp}_ips.json`;
        const filePath = path.join(__dirname, 'DATA', filename);

        const options = {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false, 
            timeZone: 'Africa/Algiers', 
        };

        const Contact_Timing = new Date(timestamp).toLocaleString('en-US', options);

        const jsonDataWithTimestamp = {
            timestamp: timestamp,
            Contact_Timing: Contact_Timing,
            path: req.body.path,
            ...req.body,
        };

        await fs.writeFile(filePath, JSON.stringify(jsonDataWithTimestamp), (err) => {
            if (err) {
                console.error('Error writing file:', err);
                res.status(500).send('Internal Server Error');
            } else {
                console.log(`IP data with timestamp and path stored in ${filename}`);

                const client = new MongoClient(uri, { useNewUrlParser: true, useUnifiedTopology: true });
                client.connect();

                const database = client.db('data');
                const collection = database.collection('ipData');

                collection.insertOne(jsonDataWithTimestamp, (insertErr) => {
                    if (insertErr) {
                        console.error('Error inserting into database:', insertErr);
                        res.status(500).send('Internal Server Error');
                    } else {
                        console.log('IP data inserted into the database successfully.');
                        client.close();
                        res.send('IPs received, stored in the file, and inserted into the database successfully.');
                    }
                });
            }
        });
    } catch (error) {
        console.error('Error storing IPs:', error);
        res.status(500).send('Internal Server Error');
    }
});

app.get('/update', (req, res) => {
    res.sendFile(path.join(__dirname, 'update', 'update.html'));
  });
  
  app.post('/update', (req, res) => {
    const { imageURL } = req.body;
    dynamicOGImageURL = imageURL;
    res.sendFile(path.join(__dirname, 'update', 'update.html'));
  });

app.get('*', (req, res) => {
    fsp.readFile(path.join(__dirname, 'public', 'index.ejs'), 'utf8')
      .then(data => ejs.render(data, { dynamicOGImageURL }))
      .then(html => res.send(html))
      .catch(err => {
        console.error(err);
        res.status(500).send('Internal Server Error');
      });
  });
  
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
