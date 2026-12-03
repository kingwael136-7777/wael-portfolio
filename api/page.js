import handler from './admin.js';
export default function page(req,res){req.pageHandler=true;req.query={...req.query,action:'page'};return handler(req,res)}
