import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'node:url';
import config from './config/index.js';
import api from './routes/api.js';
import { seedDatabase } from './services/seedService.js';
import { createSitemapXml } from './services/sitemap.js';
import { readJson } from './repositories/jsonRepository.js';

await seedDatabase();

const app=express();
const uploadsDirectory=path.resolve(process.env.UPLOADS_DIR||path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../uploads'));
const frontendDirectory=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../frontend/dist');
app.set('trust proxy',1);
app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'}}));
app.use(cors({origin:config.frontendUrl,credentials:true}));
app.use(express.json({limit:'1mb'}));
app.use('/api',rateLimit({windowMs:15*60*1000,max:300,standardHeaders:true,legacyHeaders:false}));
app.use('/api/auth',rateLimit({
  windowMs:15*60*1000,
  max:10,
  standardHeaders:true,
  legacyHeaders:false,
  message:{success:false,message:'تعداد تلاش‌ها بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید',code:'RATE_LIMITED'}
}));
app.use('/api/quotes',rateLimit({
  windowMs:60*60*1000,
  max:20,
  standardHeaders:true,
  legacyHeaders:false,
  message:{success:false,message:'تعداد درخواست‌ها بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید',code:'RATE_LIMITED'}
}));
app.use('/api',api);
app.use('/uploads',express.static(uploadsDirectory));
app.get('/healthz',(req,res)=>res.status(200).type('text/plain').send('ok'));

const publicOrigin=new URL(config.frontendUrl).origin;
app.get('/robots.txt',(req,res)=>res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${publicOrigin}/sitemap.xml`));
app.get('/sitemap.xml',async(req,res,next)=>{
  try{
    const [products,categories,brands]=await Promise.all([
      readJson('products.json'),readJson('categories.json'),readJson('brands.json')
    ]);
    res.set('Cache-Control','public, max-age=300');
    res.type('application/xml').send(createSitemapXml({origin:publicOrigin,products,categories,brands}));
  }catch(error){next(error)}
});
app.use('/api',(req,res)=>res.status(404).json({success:false,message:'مسیر API پیدا نشد',code:'NOT_FOUND'}));
if(config.isProduction){
  app.use(express.static(frontendDirectory));
  app.get('*',(req,res,next)=>{
    if(req.path.startsWith('/api/')||req.path==='/api'||req.path.startsWith('/uploads/'))return next();
    res.sendFile(path.join(frontendDirectory,'index.html'),error=>error&&next(error));
  });
}
app.use((err,req,res,next)=>{
  console.error(err);
  const status=Number(err.status)||500;
  res.status(status).json({
    success:false,
    message:status<500?err.message:'خطای داخلی سرور',
    code:status<500?(err.code||'REQUEST_ERROR'):'INTERNAL_ERROR'
  });
});
app.listen(config.port,()=>console.log(`سینا تجهیز API در پورت ${config.port} اجرا شد`));
