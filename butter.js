const http = require("node:http");
const fs = require('node:fs/promises');
const { run } = require("node:test");

class Butter {
  constructor() {
    this.server = http.createServer();
    this.routes = {}
    this.middlewares = [];

    this.server.on("request", (req, res) => {
      //Adding functions and properties to res object
      res.status = (statusCode) => {
          res.statusCode = statusCode;
          return res
      }
  
      res.sendFile = async (filePath, mimeType) => {
          const fileHandle = await fs.open(filePath, 'r'); 
          const readStream = fileHandle.createReadStream();
          
          res.setHeader('Content-Type', mimeType);
          readStream.pipe(res);
      }

      res.json = (data) => {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
      }
      
      const cb = this.routes[req.method.toLowerCase() + req.url] || null;
      
      //call all middlewares [0,1,2,3] = 4
      const runMiddlewares = (index) => {
        if(index >= this.middlewares.length) {
          if(!cb) {
            res.status(404).json({message: "Route Not Found"});
            return;
          }
          cb(req, res);
          return;
        }else{
          this.middlewares[index](req, res, () => {
            runMiddlewares(index + 1);
          });
        }
      }

      runMiddlewares(0);
    });
  }

  use(middleware) {
    this.middlewares.push(middleware)
  }


  route(method, path, cb) {
    this.routes[method.toLowerCase() + path] = cb;
  }


  listen({port, host, cb}) {
    this.server.listen(port, host, cb);
  }
}

module.exports = Butter;