(function build(){
 const fs=require('node:fs'),path=require('node:path');
 const app=path.join(__dirname,'earth-v2');
 const read=(name,encoding='utf8')=>fs.readFileSync(path.join(app,'src',name),encoding);
 const js=['sky','time','history','breakthroughs','globe','almanac','future','journey','sketch','card','main'].map(name=>read(name+'.js')).join('\n;\n')
   .replace('{{DAY}}',()=>read('day.jpg','base64')).replace('{{NIGHT}}',()=>read('night.png','base64'));
 new Function(js);
 const styles=['style','almanac','future'].map(name=>read(name+'.css')).join('\n');
 const out=read('template.html').replace('/*CSS*/',()=>styles).replace('/*APP*/',()=>js);
 if (/\{\{(DAY|NIGHT)\}\}|\/\*(CSS|APP)\*\//.test(out) || !out.includes('base64,/9j/') || !out.includes('base64,iVBOR')) throw Error('内嵌资源不完整');
 fs.mkdirSync(path.join(app,'dist'),{recursive:true});
 fs.writeFileSync(path.join(app,'dist','index.html'),out);
 fs.writeFileSync(path.join(__dirname,'Hello, Earth.html'),out);
 console.log('已生成 Hello, Earth.html 和 earth-v2/dist/index.html · '+Buffer.byteLength(out)+' bytes');
})();
