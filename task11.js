const fs = require('fs/promises')
const path = require('path');
// 1
const VOWELS = ['a', 'e', 'i', 'o', 'u', 'A', 'E', 'I', 'O', 'U'];

let totalWords = 0;
let totalVowels = 0;


async function processDirectory(dirPath) {
    const files = await fs.readdir(dirPath);

    for (const file of files) {
        const fullPath = path.join(dirPath, file);
        const stat = await fs.stat(fullPath);

        if (stat.isDirectory()) {
            await processDirectory(fullPath);
        } else if (stat.isFile() && fullPath.endsWith('.txt')) {
            const content = await fs.readFile(fullPath, 'utf-8');
            const trimmedContent = content.trim();
            
            if (trimmedContent.length > 0) {
                const words = trimmedContent.split(' ').filter(word => word.trim() !== '');
                totalWords += words.length;

                for (let i = 0; i < trimmedContent.length; i++) {
                    if (VOWELS.includes(trimmedContent[i])) {
                        totalVowels++;
                    }
                }
            }
        }
    }
}

async function main() {
    const targetDirectory = __dirname; 

    try {
        await processDirectory(targetDirectory);
        
        console.log(`Total Words: ${totalWords}`);
        console.log(`Total Vowels: ${totalVowels}`);
    } catch (error) {
        console.error( error.message);
    }
}

// main();



// 2
const http = require("http");
const url = require("url");

const FILE_PATH = path.join(__dirname, "players.json");

const readPlayersFromFile = async () => {
    try {
        const data = await fs.readFile(FILE_PATH, "utf-8");
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
};

const writePlayersToFile = async (players) => {
    await fs.writeFile(FILE_PATH, JSON.stringify(players, null, 2), "utf-8");
};

const server = http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const { pathname, query } = parsedUrl;

    if (req.method === "GET" && pathname === "/about") {
        const aboutInfo = {
            firstName: "John",
            lastName: "Doe",
            hobby: "Game Development & Programming",
            status: "University Student"
        };
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify(aboutInfo));
    }

    if (req.method === "GET" && pathname === "/players") {
        const players = await readPlayersFromFile();
        
        if (query.nation) {
            const filteredPlayers = players.filter(
                (p) => p.nation.toLowerCase() === query.nation.toLowerCase()
            );
            res.writeHead(200, { "Content-Type": "application/json" });
            return res.end(JSON.stringify(filteredPlayers));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify(players));
    }

    if (req.method === "POST" && pathname === "/players") {
        let body = "";
        req.on("data", (chunk) => {
            body += chunk;
        });

        req.on("end", async () => {
            try {
                const parsedBody = JSON.parse(body);

                if (!parsedBody.name || !parsedBody.nation || !parsedBody.age) {
                    res.writeHead(400, { "Content-Type": "application/json" });
                    return res.end(JSON.stringify({ message: "Validation Error: name, nation and age are required!" }));
                }

                if (typeof parsedBody.age !== "number" || parsedBody.age <= 0) {
                    res.writeHead(400, { "Content-Type": "application/json" });
                    return res.end(JSON.stringify({ message: "Validation Error: age must be a positive number!" }));
                }

                const players = await readPlayersFromFile();
                const lastId = players[players.length - 1]?.id || 0;

                const newPlayer = {
                    id: lastId + 1,
                    name: parsedBody.name,
                    nation: parsedBody.nation.toLowerCase(),
                    age: parsedBody.age
                };

                players.push(newPlayer);
                await writePlayersToFile(players);

                res.writeHead(201, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({ message: "Player created successfully", player: newPlayer }));
            } catch (err) {
                res.writeHead(400, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({ message: "Invalid JSON data" }));
            }
        });
        return;
    }

    if (req.method === "DELETE" && pathname.startsWith("/players/")) {
        const playerID = pathname.split("/")[2];
        const players = await readPlayersFromFile();
        
        const index = players.findIndex((player) => player.id === Number(playerID));
        
        if (index === -1) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({ message: "Player not found" }));
        }

        players.splice(index, 1);
        await writePlayersToFile(players);

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ message: "Player deleted successfully" }));
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message: "Route not found" }));
});

server.listen(4000, () => {
    console.log("Server is running on host http://localhost:4000");
});