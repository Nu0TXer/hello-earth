(function build(){
 const fs=require('node:fs'),path=require('node:path');
 const app=path.join(__dirname,'earth-v2');
 const read=(name,encoding='utf8')=>fs.readFileSync(path.join(app,'src',name),encoding);
 const modules=['sky','time','history','breakthroughs','globe','almanac','future','journey','sketch','card','main',
    'satellite.min','neighbors','atlas','instruments','voyage','flight','survey','skies','lab','memories','welcome'];
 const js='/*! satellite.js 6.0.1\n'+fs.readFileSync(path.join(app,'docs','satellite-license.md'),'utf8')+'*/\n'+
   modules.map(name=>read(name+'.js')).join('\n;\n')
   .replace('{{DAY}}',()=>read('day.jpg','base64')).replace('{{NIGHT}}',()=>read('night.png','base64'))
   .replace('{{AUDIO}}',()=>read('first-light.mp3','base64'))+'\n;Atlas.boot();';
 new Function(js);
 const styles=['style','almanac','future','atlas','memories'].map(name=>read(name+'.css')).join('\n');
 const out=read('template.html').replace('/*CSS*/',()=>styles).replace('/*APP*/',()=>js).replace(/\r\n/g,'\n');
 if(out.includes('{{AUDIO}}')||!out.includes('data:audio/mpeg;base64,'))throw Error('配乐嵌入失败');
 if (/\{\{(DAY|NIGHT)\}\}|\/\*(CSS|APP)\*\//.test(out) || !out.includes('base64,/9j/') || !out.includes('base64,iVBOR')) throw Error('内嵌资源不完整');
 fs.mkdirSync(path.join(app,'dist'),{recursive:true});
 fs.writeFileSync(path.join(app,'dist','index.html'),out);
 require('./earth-v2/src/pwa.cjs')(path.join(app,'dist'),out);
 fs.writeFileSync(path.join(__dirname,'Hello, Earth.html'),out);
 console.log('已生成 Hello, Earth.html 和 earth-v2/dist/index.html · '+Buffer.byteLength(out)+' bytes');
})();
