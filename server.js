const Butter = require("./butter.js");

const PORT = 4040;

const Users = [
  { id: 1, name: "Alice", userName: "alice123", password: "string" },
  { id: 2, name: "Bob", userName: "bob123", password: "string"  },
  { id: 3, name: "Charlie", userName: "charlie123", password: "string"  },
]

const posts = [
  { id: 1, title: "First Post", body: "This is the content of the first post.", userId: 1 },
  { id: 2, title: "Second Post", body: "This is the content of the second post.", userId: 2 },
  { id: 3, title: "Third Post", body: "This is the content of the third post.", userId: 3 },
];

const sessions = [];

const server = new Butter();

server.use((req, res, next) => {
  let body = ''
  req.on("data", (chunk) => {
    body += chunk.toString('utf-8');    
  });

  req.on("end", () => {
    req.body = body ? JSON.parse(body) : {};
    console.log("body", req.body);
    next();
  })
});

server.use((req, res, next) => {
  const cookies = req.headers.cookie;
  
  if(cookies){
    const sessionCookie = cookies.split("; ").find(c => c.startsWith("token="));
    if(sessionCookie){
      const sessionId = sessionCookie.split("=")[1];
      const session = sessions.find(s => s.sessionId === sessionId);
      if(session){
        const user = Users.find(u => u.id === session.userId);
        if(user){
          req.user = user;
          console.log("user", user);
        }     
      }
    }
  }
  next();
});

server.use((req, res, next) => {
  const homeRoutes = ['/', '/profile', '/login', '/new-post'];
  
  if(homeRoutes.includes(req.url) && req.method === "GET"){
    res.sendFile("./public/index.html", "text/html");
    return;
  }
  next();
});

server.route("GET", "/", (req, res) => {
  res.status(200).sendFile("./public/index.html", "text/html");
});

server.route("GET", "/styles.css", (req, res) => {
  res.status(200).sendFile("./public/styles.css", "text/css");
});

server.route("GET", "/scripts.js", (req, res) => {
  res.status(200).sendFile("./public/scripts.js", "application/javascript");
});

server.route("GET", "/api/posts", (req, res) => {
  const enrichedPosts = posts.map(post => {
    const user = Users.find(u => u.id === post.userId);
    return {
      ...post,
      author: user.userName,
    };
  });
  res.status(200).json(enrichedPosts);
});

server.route("POST", "/api/posts", (req, res) => {
  const title = req.body.title;
  const body = req.body.body;

  if(!req.user){
    res.status(401).json({message: "Unauthorized"});
    return;
  }

  const newPost = {
    id: posts.length + 1,
    title,
    body,
    userId: req.user.id,
  };

  posts.push(newPost);
  res.status(200).json(newPost);
});

server.route("POST", "/api/login", (req, res) => {;
  
    const userName = req.body.username;
    const password = req.body.password;
  
    const user = Users.find(u => u.userName === userName && u.password === password);
  
    if(user){
      const sessionId = Math.floor(Math.random() * 1000000).toString();
      sessions.push({sessionId, userId: user.id});

      res.setHeader("Set-Cookie", `token=${sessionId}; HttpOnly; Path=/; Max-Age=3600`);
      res.status(200).json({message: "Login successful"});
  
    }else{
      res.status(401).json({message: "Invalid Credentials"});
    }
  
})

server.route("GET", "/api/user", (req, res) => {
  if(req.user){
    res.status(200).json({ name: req.user.name, username: req.user.userName });
  }else{
    res.status(401).json({message: "Unauthorized"});
  }
})

server.route('PUT', '/api/user', (req, res) => {

    const newName = req.body.name;
    const userName = req.body.username;
    const password = req.body.password;
    
    if(req.user){
      req.user.name = newName || req.user.name;
      req.user.userName = userName || req.user.userName;    
      if(password){
        req.user.password = password || req.user.password;
      }

      res.status(200).json({message: "User updated successfully"});
  
    }else{
      res.status(401).json({message: "Invalid Credentials"});
    }
});

server.route("DELETE", "/api/logout", (req, res) => {
  res.setHeader("Set-Cookie", `token=; HttpOnly; Path=/; Max-Age=0`);
  const sessionIndex = sessions.findIndex(s => s.userId === req.user.id);
  if(sessionIndex !== -1){
    sessions.splice(sessionIndex, 1);
  }
  res.status(200).json({message: "Logged out successfully"});
})

server.listen({
  port: PORT,
  host: "localhost",
  cb: () => {
    console.log(`Server is listening on http://localhost:${PORT}`);
  },
});