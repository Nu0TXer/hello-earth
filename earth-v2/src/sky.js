// Hello, Earth · 初见地球。天球投影与月面渲染，数据出处与精度见 docs/astronomy.md。
const Astro = (() => {
  'use strict';
  const rad = Math.PI / 180, tau = 2*Math.PI;
  const wrap = a => (a % 360 + 360) % 360;
  const signed = a => wrap(a + 180) - 180;
  const sin = d => Math.sin(d*rad), cos = d => Math.cos(d*rad);
  const asin = x => Math.asin(Math.max(-1,Math.min(1,x)))/rad;
  const atan = (y,x) => Math.atan2(y,x)/rad;

  // Hipparcos bright stars: J2000 right ascension and declination in degrees, V, spectral class index.
  const stars = [
    [101.25,-16.7,-1.44,2], [96,-52.7,-0.62,3], [220,-60.8,-0.27,4], [214,19.2,-0.05,5],
    [279.25,38.8,0.03,2], [79.25,46,0.08,4], [78.75,-8.2,0.18,1], [114.75,5.2,0.4,3],
    [24.5,-57.2,0.45,1], [88.75,7.4,0.45,6], [211,-60.4,0.61,1], [297.75,8.9,0.76,2],
    [186.75,-63.1,0.77,1], [69,16.5,0.87,5], [201.25,-11.2,0.98,1], [247.25,-26.4,1.06,6],
    [116.25,28,1.16,5], [344.5,-29.6,1.17,2], [192,-59.7,1.25,1], [310.25,45.3,1.25,2],
    [152,12,1.36,1], [104.75,-29,1.5,1], [113.75,31.9,1.58,2], [187.75,-57.1,1.59,6],
    [263.5,-37.1,1.62,1], [81.25,6.3,1.64,1], [81.5,28.6,1.65,1], [138.25,-69.7,1.67,2],
    [84,-1.2,1.69,1], [332,-47,1.73,1], [85.25,-1.9,1.74,0], [122.5,-47.3,1.75,-1],
    [193.5,56,1.76,2], [51,49.9,1.79,3], [276,-34.4,1.79,1], [166,61.8,1.81,5],
    [107,-26.4,1.83,3], [207,49.3,1.85,1], [125.75,-59.5,1.86,5], [264.25,-43,1.86,3],
    [90,44.9,1.9,2], [252.25,-69,1.91,5], [99.5,16.4,1.93,2], [131.25,-54.7,1.93,2],
    [306.5,-56.7,1.94,1], [38,89.3,1.97,3], [95.75,-18,1.98,1], [142,-8.7,1.99,5],
    [31.75,23.5,2.01,5], [155,19.8,2.01,5], [11,-18,2.04,5], [283.75,-26.3,2.05,1],
    [211.75,-36.4,2.06,5], [2,29.1,2.07,1], [17.5,35.6,2.07,6], [87,-9.7,2.07,1],
    [222.75,74.2,2.07,5], [340.75,-46.9,2.07,6], [263.75,12.6,2.08,2], [47,41,2.09,1],
    [31,42.3,2.1,5], [177.25,14.6,2.14,2], [14.25,60.7,2.15,1], [190.5,-49,2.2,2],
    [121,-40,2.21,0], [139.25,-59.3,2.21,2], [233.75,26.7,2.22,2], [137,-43.4,2.23,5],
    [201,54.9,2.23,2], [305.5,40.3,2.23,3], [10.25,56.5,2.24,5], [269.25,51.5,2.24,5],
    [83,-0.3,2.25,0], [2.25,59.2,2.28,3], [205,-53.5,2.29,1], [240,-22.6,2.29,1],
    [252.5,-34.3,2.29,5], [220.5,-47.4,2.3,1], [219,-42.2,2.33,1], [165.5,56.4,2.34,2],
    [221.25,27.1,2.35,5], [326,9.9,2.38,5], [265.5,-39,2.39,1], [6.5,-42.3,2.4,5],
    [178.5,53.7,2.41,2], [257.5,-15.7,2.43,2], [346,28.1,2.44,6], [111,-29.3,2.45,1],
    [319.75,62.6,2.45,2], [140.5,-55,2.47,1], [311.5,34,2.48,5], [346.25,15.2,2.49,1],
    [45.5,4.1,2.54,6], [249.25,-10.6,2.54,0], [209,-47.3,2.55,1], [168.5,20.5,2.56,2],
    [241.25,-19.8,2.56,1], [83.25,-17.8,2.58,3], [182,-50.7,2.58,1], [184,-17.5,2.58,1],
    [285.75,-29.9,2.6,2], [229.25,-9.4,2.61,1], [236,6.4,2.63,5], [28.75,20.8,2.64,2],
    [222.75,-16,2.64,2], [85,-34.1,2.65,1], [90,37.2,2.65,2], [188.5,-23.4,2.65,4],
    [21.5,60.2,2.66,2], [208.75,18.4,2.68,4], [224.75,-43.1,2.68,1], [74.25,33.2,2.69,5],
    [161.75,-49.4,2.69,4], [189.25,-69.1,2.69,1], [262.75,-37.3,2.7,1], [109.25,-37.1,2.71,5],
    [275.25,-29.8,2.72,5], [296.5,10.6,2.72,5], [243.5,-3.7,2.73,6], [246,61.5,2.73,4],
    [160.75,-64.4,2.74,1], [190.5,-1.5,2.74,3], [83.75,-5.9,2.75,0], [200.25,-36.7,2.75,2],
    [265.75,4.6,2.76,5], [77,-5.1,2.78,2], [247.5,21.5,2.78,4], [183.75,-58.7,2.79,1],
    [262.5,52.3,2.79,4], [194,38.3,2.8,2], [233.75,-41.2,2.8,1], [82,-20.8,2.81,4],
    [250.25,31.6,2.81,3], [6.5,-77.3,2.82,4], [249,-28.2,2.82,1], [277,-25.4,2.82,5],
    [3.25,15.2,2.83,1], [122,-24.3,2.83,3], [238.75,-63.4,2.83,3], [58.5,31.9,2.84,1],
    [261.25,-55.5,2.84,5], [263,-49.9,2.84,1], [56.75,24.1,2.85,1], [195.5,11,2.85,4],
    [326.75,-16.1,2.85,2], [29.75,-61.6,2.86,3], [296.25,45.1,2.86,1], [95.75,22.5,2.87,6],
    [229.75,-68.7,2.87,2], [334.75,-60.3,2.87,5], [44.5,-40.3,2.88,2], [287.5,-21,2.88,3],
    [111.75,8.3,2.89,1], [239.75,-26.1,2.89,1], [59.5,40,2.9,1], [245.25,-25.6,2.9,1],
    [292.75,28,2.9,5], [323,-5.6,2.9,4], [46.25,53.5,2.91,4], [146.75,-65.1,2.92,2],
    [340.75,30.2,2.93,4], [102.5,-50.6,2.94,5], [187.5,-16.5,2.94,1], [331.5,-0.3,2.95,4],
    [59.5,-13.5,2.97,6], [84.5,21.1,2.97,1], [146.5,23.8,2.97,4], [271.5,-30.4,2.98,5],
    [199.75,-23.2,2.99,4], [267,-40.1,2.99,3], [286.25,13.9,2.99,2], [32.5,35,3,2],
    [167.5,44.5,3,5], [230.25,71.8,3,2], [253,-38,3,1], [328.5,-37.4,3,1],
    [55.75,47.8,3.01,1], [95,-30.1,3.02,1], [105.75,-23.8,3.02,1], [182.5,-22.6,3.02,5],
    [75.5,43.8,3.03,3], [191.5,-68.1,3.04,1], [218,38.3,3.04,2], [305.25,-14.8,3.05,4],
    [101,25.1,3.06,4], [155.5,41.5,3.06,6], [288.25,67.7,3.07,4], [274.5,-36.8,3.1,6],
    [133.75,5.9,3.11,4], [162.5,-16.2,3.11,5], [174,-63,3.11,1], [309.5,-47.3,3.11,5],
    [87.75,-35.8,3.12,5], [134.75,48,3.12,2], [254.75,-56,3.12,5], [258.75,24.8,3.12,2],
    [224.75,-42.1,3.13,1], [140.25,34.4,3.14,5], [142.75,-57,3.16,5], [258.75,36.8,3.16,5],
    [99.5,-43.2,3.17,1], [143.25,51.7,3.17,3], [257.25,65.7,3.17,1], [281.5,-27,3.17,1],
    [76.75,41.2,3.18,1], [220.75,-65,3.18,3], [72.5,7,3.19,3], [76.25,-22.4,3.19,5],
    [254.5,9.4,3.19,5], [267.5,-37,3.19,5], [318.25,30.2,3.21,4], [354.75,77.6,3.21,5],
    [230.25,-40.6,3.22,1], [244.5,-4.7,3.23,4], [275.25,-2.9,3.23,5], [322.25,70.6,3.23,1],
    [102,-61.9,3.24,2], [302.75,-0.8,3.24,1], [112.25,-43.3,3.25,5], [211.5,-26.7,3.25,5],
    [226,-25.3,3.25,6], [284.75,32.7,3.25,1], [56.75,-74.2,3.26,6], [9.75,30.9,3.27,5],
    [260.5,-25,3.27,1], [343.75,-15.8,3.27,2], [78.25,-16.2,3.29,1], [153.5,-70,3.29,1],
    [231.25,59,3.29,5], [68.5,-55,3.3,2], [158,-61.7,3.3,1], [207.5,-42.5,3.3,1],
    [93.75,22.5,3.31,6], [258.75,14.4,3.31,6], [261.25,-56.4,3.31,1], [16.5,-46.7,3.32,4],
    [46.25,38.8,3.32,6], [183.75,57,3.32,2], [258,-43.2,3.32,3], [269.75,-9.8,3.32,5],
    [286.75,-27.7,3.32,5], [63.5,-62.5,3.33,4], [168.5,15.4,3.33,2], [117.25,-24.9,3.34,4],
    [28.5,63.7,3.35,1], [81,-2.4,3.35,1], [101.25,12.9,3.35,3], [127.5,60.7,3.35,4],
    [291.25,3.1,3.36,3], [230.75,-44.7,3.37,1], [203.75,-0.6,3.38,2], [131.75,6.4,3.38,4],
    [83.75,9.9,3.39,0], [154.25,-61.3,3.39,5], [194,3.4,3.39,6], [332.75,58.2,3.39,5],
    [67.25,15.9,3.4,2], [22,-43.3,3.41,5], [60.25,12.5,3.41,1], [207.5,-41.7,3.41,1],
    [228,-52.1,3.41,4], [311.25,61.8,3.41,5], [340.25,10.8,3.41,1], [28.25,29.6,3.42,3],
    [240,-38.4,3.42,1], [266.5,27.7,3.42,4], [311.25,-66.2,3.42,2], [137.75,-58.9,3.43,1],
    [154.25,23.4,3.43,3], [286.5,-4.9,3.43,1], [154.25,42.9,3.45,2], [12.25,57.8,3.46,4],
    [17.25,-10.2,3.46,5], [119.25,-53,3.46,1], [229,33.3,3.46,4], [40.75,3.2,3.47,2],
    [151.75,16.8,3.48,2], [250.75,38.9,3.48,4], [26,-15.9,3.49,4], [105.5,-27.9,3.49,5],
    [169.5,33.1,3.49,5], [225.5,40.4,3.49,4], [276.75,-46,3.49,1], [342.25,-51.3,3.49,2],
    [102.5,-32.5,3.5,1], [110,22,3.5,3], [342.5,66.2,3.5,5], [299.75,19.5,3.51,5],
    [342.5,24.6,3.51,4], [55.75,-9.8,3.52,5], [145.25,9.9,3.52,2], [149.25,-54.6,3.52,1],
    [282.5,33.4,3.52,1], [284.5,-21.1,3.52,5], [332.5,6.2,3.52,2], [67.25,19.2,3.53,5],
    [124.25,9.2,3.53,5], [173.25,-31.9,3.54,4], [237.5,-3.4,3.54,2], [264.5,-15.4,3.54,3]
  ];
  // Meeus 47.A / 47.B. Harmonic indices D,M,M',F; amplitudes expressed here in degrees and km.
  const lonDist = [
    [0,0,1,0,6.288774,-20905.355], [2,0,-1,0,1.274027,-3699.111],
    [2,0,0,0,0.658314,-2955.968], [0,0,2,0,0.213618,-569.925],
    [0,1,0,0,-0.185116,48.888], [0,0,0,2,-0.114332,-3.149],
    [2,0,-2,0,0.058793,246.158], [2,-1,-1,0,0.057066,-152.138],
    [2,0,1,0,0.053322,-170.733], [2,-1,0,0,0.045758,-204.586],
    [0,1,-1,0,-0.040923,-129.62], [1,0,0,0,-0.03472,108.743],
    [0,1,1,0,-0.030383,104.755], [2,0,0,-2,0.015327,10.321],
    [0,0,1,2,-0.012528,0], [0,0,1,-2,0.01098,79.661],
    [4,0,-1,0,0.010675,-34.782], [0,0,3,0,0.010034,-23.21],
    [4,0,-2,0,0.008548,-21.636], [2,1,-1,0,-0.007888,24.208],
    [2,1,0,0,-0.006766,30.824], [1,0,-1,0,-0.005163,-8.379],
    [1,1,0,0,0.004987,-16.675], [2,-1,1,0,0.004036,-12.831],
    [2,0,2,0,0.003994,-10.445], [4,0,0,0,0.003861,-11.65],
    [2,0,-3,0,0.003665,14.403], [0,1,-2,0,-0.002689,-7.003],
    [2,0,-1,2,-0.002602,0], [2,-1,-2,0,0.00239,10.056],
    [1,0,1,0,-0.002348,6.322], [2,-2,0,0,0.002236,-9.884],
    [0,1,2,0,-0.00212,5.751], [0,2,0,0,-0.002069,0],
    [2,-2,-1,0,0.002048,-4.95], [2,0,1,-2,-0.001773,4.13],
    [2,0,0,2,-0.001595,0], [4,-1,-1,0,0.001215,-3.958],
    [0,0,2,2,-0.00111,0], [3,0,-1,0,-0.000892,3.258]
  ];
  const latTerms = [
    [0,0,0,1,5.128122], [0,0,1,1,0.280602],
    [0,0,1,-1,0.277693], [2,0,0,-1,0.173237],
    [2,0,-1,1,0.055413], [2,0,-1,-1,0.046271],
    [2,0,0,1,0.032573], [0,0,2,1,0.017198],
    [2,0,1,-1,0.009266], [0,0,2,-1,0.008822],
    [2,-1,0,-1,0.008216], [2,0,-2,-1,0.004324],
    [2,0,1,1,0.0042], [2,1,0,-1,-0.003359],
    [2,-1,-1,1,0.002463], [2,-1,0,1,0.002211],
    [2,-1,-1,-1,0.002065], [0,1,-1,-1,-0.00187],
    [4,0,-1,-1,0.001828], [0,1,0,1,-0.001794],
    [0,0,0,3,-0.001749], [0,1,-1,1,-0.001565],
    [1,0,0,1,-0.001491], [0,1,1,1,-0.001475],
    [0,1,1,-1,-0.00141], [0,1,0,-1,-0.001344],
    [1,0,0,-1,-0.001335], [0,0,3,1,0.001107],
    [4,0,0,-1,0.001021], [4,0,-1,1,0.000833],
    [0,0,1,-3,0.000777], [4,0,-2,1,0.000671]
  ];

  const toEquator = (days,lon,lat,distance) => {
    const e = 23.43929 - .0000003563*days;
    return {lon:wrap(lon),lat,distance,
      ra:wrap(atan(sin(lon)*cos(e)-Math.tan(lat*rad)*sin(e),cos(lon))),
      dec:asin(sin(lat)*cos(e)+cos(lat)*sin(e)*sin(lon))};
  };
  function positionSun(d) {
    const g = 357.529 + .98560028*d;
    return toEquator(d,280.459+.98564736*d + 1.915*sin(g)+.020*sin(2*g), 0,
      149597870.7*(1.00014-.01671*cos(g)-.00014*cos(2*g)));
  }
  function positionMoon(d) {
    const deltaT = [-3,10,21,24,24,29,33,40,51,57,64,66,69,70];
    const step = Math.min(12.999,Math.max(0,10+d/3652.5)), j=Math.floor(step);
    const t=(d+(deltaT[j]+(step-j)*(deltaT[j+1]-deltaT[j]))/86400)/36525;
    const L=218.3164477+t*(481267.88123421+t*(-.0015786+t*(1/538841-t/65194000)));
    const D=297.8501921+t*(445267.1114034+t*(-.0018819+t*(1/545868-t/113065000)));
    const M=357.5291092+t*(35999.0502909+t*(-.0001536+t/24490000));
    const N=134.9633964+t*(477198.8675055+t*(.0087414+t*(1/69699-t/14712000)));
    const F=93.272095+t*(483202.0175233+t*(-.0036539+t*(-1/3526000+t/863310000)));
    const e=1-t*(.002516+.0000074*t), E=[1,e,e*e];
    const A=119.75+131.849*t, B=53.09+479264.290*t, C=313.45+481266.484*t;
    let lon=L+.003958*sin(A)+.001962*sin(L-F)+.000318*sin(B), distance=385000.56;
    let lat=-.002235*sin(L)+.000382*sin(C)+.000175*(sin(A-F)+sin(A+F))+.000127*sin(L-N)-.000115*sin(L+N);
    for (const [i,m,n,f,a,r] of lonDist) {
      const arg=i*D+m*M+n*N+f*F, weight=E[Math.abs(m)];
      lon+=weight*a*sin(arg);
      distance+=weight*r*cos(arg);
    }
    for (const [i,m,n,f,b] of latTerms) lat+=E[Math.abs(m)]*b*sin(i*D+m*M+n*N+f*F);
    return toEquator(d,lon,lat,distance);
  }

  function siderealAt(d,lon) {
    const t=d/36525;
    return wrap(280.46061837+360.98564736629*d+t*t*(.000387933-t/38710000)+lon);
  }
  const horizon = (sidereal,lat) => {
    const s=sin(lat), c=cos(lat);
    return ({ra,dec}) => {
      const h=sidereal-ra, a=sin(dec), b=cos(dec), x=b*cos(h);
      return {alt:asin(s*a+c*x), az:wrap(atan(-b*sin(h), c*a-s*x))};
    };
  };
  function precession(d) {
    const t=d/36525;
    const zeta=t*(2306.2181+t*(.30188+.017998*t))/3600;
    const z=t*(2306.2181+t*(1.09468+.018203*t))/3600;
    const theta=t*(2004.3109-t*(.42665+.041833*t))/3600;
    const a=cos(theta), b=sin(theta);
    return (ra,dec) => {
      const h=ra+zeta, x=cos(dec)*cos(h), y=cos(dec)*sin(h), v=sin(dec);
      return {ra:atan(y,a*x-b*v)+z, dec:asin(b*x+a*v)};
    };
  }

  function moonPhase(d,sun,moon) {
    const diff=wrap(moon.lon-sun.lon);
    const elong=Math.acos(Math.min(1,Math.max(-1,cos(diff)*cos(moon.lat))));
    const i=Math.atan2(sun.distance*Math.sin(elong),moon.distance-sun.distance*Math.cos(elong));
    let newMoon=d-diff/360*29.53059;
    for(let k=0;k<6;k++) newMoon-=signed(positionMoon(newMoon).lon-positionSun(newMoon).lon)/12.19;
    const names=['新月','蛾眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月'];
    const nearest=Math.round(diff/90);
    const index=(Math.abs(diff-nearest*90)<7 ? nearest*2 : Math.floor(diff/90)*2+1)%8;
    return {phase:names[index],lit:(1+Math.cos(i))/2,age:Math.max(0,d-newMoon),waxing:diff<180};
  }
  // SPICE PCK 00011, BODY3_NUT_PREC_ANGLES and BODY301_NUT_PREC_RA/DEC.
  // Offsets in degrees, rates per Julian century. Only pole terms are needed.
  const poleTerms=[
    [125.045,-1935.5364525,-3.8787,1.5419],[250.089,-3871.072905,-.1204,.0239],
    [260.008,475263.3328725,.07,-.0278],[176.625,487269.629985,-.0172,.0068],
    [311.589,964468.49931,.0072,-.0029],[134.963,477198.869325,0,.0009],
    [15.134,-5806.6093575,-.0052,.0008],[25.053,473327.79642,.0043,-.0009]
  ];
  function lunarPole(d){
    const t=d/36525;
    let ra=269.9949+.0031*t,dec=66.5392+.0130*t;
    for(const [a,b,x,y] of poleTerms){ra+=x*sin(a+b*t);dec+=y*cos(a+b*t)}
    return {ra,dec};
  }
  // Screen rotation from the right towards the bottom, in local horizon coordinates.
  function limb(az,alt,q){
    const da=q.az-az;
    return Math.atan2(sin(alt)*cos(q.alt)*cos(da)-cos(alt)*sin(q.alt),cos(q.alt)*sin(da));
  }
  function snapshot(ms,{lat,lon}) {
    const d=ms/86400000-10957.5;
    const sidereal=siderealAt(d,+lon);
    const project=horizon(sidereal,+lat), precess=precession(d);
    const moon=positionMoon(d), sun=positionSun(d), m=project(moon), s=project(sun);
    const entries=stars.map(([ra,de,mag,type],i)=>({...project(precess(ra,de)),mag,type,id:i+1,name:labels[i+1]}));
    const moonAlt=atan(sin(m.alt)-6371/moon.distance,cos(m.alt));
    const pole=lunarPole(d);
    const moonRoll=limb(m.az,moonAlt,project(precess(pole.ra,pole.dec)))+Math.PI/2;
    const brightLimb=limb(m.az,moonAlt,s);
    const info={ms,...moonPhase(d,sun,moon),sunAlt:s.alt,sunAz:s.az,moonRoll,brightLimb,
      moonAlt, moonAz:m.az,sidereal,visible:entries.filter(p=>p.alt>=0).length};
    const named=entries.filter(p=>p.name&&p.alt>0);
    const picks=named.filter(p=>p.alt>12);
    const highlights=(picks.length>=3?picks:named)
       .sort((a,b)=>a.mag-b.mag-.018*(a.alt-b.alt)).slice(0,3);
    return {entries,info,project,precess,highlights};
  }

  const initialized=new WeakSet();
  function frame(canvas) {
    const rect=canvas.getBoundingClientRect();
    const side=Math.min(canvas.clientWidth,canvas.clientHeight)||Math.min(rect.width,rect.height)||300;
    const n=Math.min(2200,Math.round(side*Math.min(3,Math.max(1.5,globalThis.devicePixelRatio||1))));
    if (!initialized.has(canvas) && !canvas.style.width && !canvas.style.height &&
        rect.width===canvas.width && rect.height===canvas.height && n!==canvas.width &&
        (!globalThis.getComputedStyle || globalThis.getComputedStyle(canvas).aspectRatio==='auto')) {
      canvas.style.width=rect.width+'px'; canvas.style.height=rect.height+'px';
    }
    initialized.add(canvas);
    if(canvas.width!==n) canvas.width=n;
    if(canvas.height!==n) canvas.height=n;
    const c=canvas.getContext('2d');
    c.setTransform(n/side,0,0,n/side,0,0);
    c.clearRect(0,0,side,side);
    return {c,side};
  }
  const clamp=x=>Math.min(1,Math.max(0,x));

  // Mean near-side geography in an orthographic view. The surface detail is procedural.
  const basins = [
    [-14,34,.32,.26],[-25,48,.22,.08],[-45,17,.27,.30],[-34,6,.25,.22],
    [-55,-5,.15,.37],[-30,-20,.18,.16],[-38,-26,.11,.12],[-17,-11,.18,.16],
    [18,28,.207,.18],[31,8,.23,.177],[54,-5,.134,.18],[36,-15,.126,.088],
    [59,17,.081,.122],[5,47,.29,.05],[-9,12,.14,.073],[5,5,.098,.046],
    [7,-6,.078,.062],[-4,-27,.07,.044],[66,4,.068,.076],[-18,-24,.07,.074]
  ].map(([lon,lat,w,h])=>[sin(lon)*cos(lat),-sin(lat),w,h]);
  let terrain;
  function albedo(n) {
    if(terrain?.n===n) return terrain.map;
    let seed=0x2a852b01;
    const rnd=()=>{ seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; };
    const grid=Float32Array.from({length:65536},()=>rnd()-.5);
    function noise(a,b) {
      let x=Math.floor(a),y=Math.floor(b);
      const x1=(x+1)&255, y1=((y+1)&255)*256;
      let f=a-x,g=b-y; f=f*f*(3-2*f); g=g*g*(3-2*g);
      x&=255; y=(y&255)*256;
      return (1-g)*((1-f)*grid[x+y]+f*grid[x1+y])+g*((1-f)*grid[x+y1]+f*grid[x1+y1]);
    }
    const map=new Float32Array(n*n), r=n/2;
    for(let k=0;k<map.length;k++){
      const x=(k%n+.5-r)/r, y=(Math.floor(k/n)+.5-r)/r;
      if(x*x+y*y>1) continue;
      const a=noise(8*x,8*y), b=noise(17*x,17*y), c=noise(49*x,49*y), d=noise(113*x,113*y);
      const X=x+.11*a+.04*c,Y=y+.09*noise(8*y,8*x)+.025*d;
      let m=5;
      for(let j=0;j<basins.length;j++){
        const q=basins[j], u=(X-q[0])/q[2], v=(Y-q[1])/q[3];
        m=Math.min(m,u*u+v*v);
      }
      const t=.81+.14*a+.125*b+.113*c+.10*d+.088*(rnd()-.5);
      map[k]=t-.30*clamp((1.15-m+.5*b+.35*c+.28*d)*1.9);
    }
    function crater(x,y,size,strength,rays) {
      const reach=r*size*(rays?12:1.3), x0=(1+x)*r, y0=(1+y)*r;
      const angle=Math.atan2(y,x), cs=Math.cos(angle), sn=Math.sin(angle);
      const z=Math.sqrt(Math.max(.03,1-x*x-y*y));
      for(let j=Math.max(0,Math.floor(y0-reach));j<Math.min(n,y0+reach);j++){
        for(let i=Math.max(0,Math.floor(x0-reach));i<Math.min(n,x0+reach);i++){
          const k=i+j*n;
          if(map[k]<=0) continue;
          const a=(i+.5-x0)/(r*size), b=(j+.5-y0)/(r*size);
          const u=(cs*a+sn*b)/z, v=cs*b-sn*a;
          const h=Math.sqrt(u*u+v*v);
          if(h<1.24){
            map[k]+=strength*(h<.78 ? -.075+.12*a : .165*(1-.6*a))*(1-.38*h);
          }
          if(rays&&h<12){
            const p=Math.atan2(b,a);
            const w=noise(59*p,5*x)+.5*noise(14*p,1)+.14;
            map[k]+=strength*(h<1.3?.23:.48*Math.max(0,w)*(1-h/12)/(1+.24*h));
          }
        }
      }
    }
    for(let j=0;j<3600;j++){
      const x=rnd()*2-1,y=rnd()*2-1;
      if(x*x+y*y<.998) crater(x,y,.002+.016*rnd()**4,.3+rnd()*.62,false);
    }
    for(const [l,b,s] of [[-11,-43,.027],[-20,10,.028],[-47,23,.012],[-11,52,.029],[-14,-58,.065],[58,-43,.054],[19,-15,.029],[-6,-9,.039],[-51,-24,.033]]){
      crater(sin(l)*cos(b),-sin(b),s,1.1,s<.029);
    }
    terrain={n,map};
    return map;
  }

  let lunarSheet, lunarKey;
  function moonImage(c,diameter,lit,angle) {
    const n=Math.min(900,Math.max(144,Math.ceil(diameter/2)*2));
    const key=n+'/'+lit.toFixed(6)+'/'+angle.toFixed(5);
    if (lunarKey===key) return lunarSheet;
    if (!lunarSheet) lunarSheet=c.canvas.ownerDocument.createElement('canvas');
    lunarSheet.width=lunarSheet.height=n;
    const context=lunarSheet.getContext('2d'), pixels=context.createImageData(n,n);
    const rgb=pixels.data, rock=albedo(n), r=n/2;
    const lightZ=2*lit-1, rho=Math.sqrt(Math.max(0,1-lightZ*lightZ));
    const lightX=rho*Math.cos(angle),lightY=rho*Math.sin(angle);
    for(let k=0;k<rock.length;k++){
      if(!rock[k]) continue;
      const x=(k%n+.5-r)/r, y=(Math.floor(k/n)+.5-r)/r;
      const z=Math.sqrt(Math.max(0,1-x*x-y*y)), dot=x*lightX+y*lightY+z*lightZ;
      const solar=clamp(dot+.16*(rock[k]-.73)*(1-Math.abs(lightZ)));
      const glow=rock[k]*(.16-.085*lit);
      const v=rock[k]*Math.pow(solar,.44)*(1.24-.2*z);
      rgb[4*k]=247*v+174*glow+6;
      rgb[4*k+1]=236*v+201*glow+11;
      rgb[4*k+2]=214*v+249*glow+19;
      rgb[4*k+3]=255*clamp(z*z*r/2);
    }
    context.putImageData(pixels,0,0);
    lunarKey=key;
    return lunarSheet;
  }
  function moon(canvas,info) {
    const {c,side}=frame(canvas);
    c.save();
    c.shadowBlur=canvas.width*.04;
    c.shadowColor='rgba(255,227,183,'+(.08+.24*info.lit)+')';
    c.translate(side/2,side/2); c.rotate(info.moonRoll);
    c.drawImage(moonImage(c,canvas.width,info.lit,info.brightLimb-info.moonRoll),-.445*side,-.445*side,.89*side,.89*side);
    c.restore();
    return info;
  }

  // Conventional stick figures, with 1-based indices into the catalogue above.
  const figures=[
    [10,26,73,29,31,10],[73,7,56,31],[26,253,10],[29,123],
    [74,71,63,109,245],[36,80,85,238,36],[238,33,69,38],
    [20,70,157],[147,70,91],[97,76,154],[76,156,16,135,77,175,239,40,170,83,25,115],
    [167,269,50,277,21,243,62,96,50],[243,96],[23,185,148,233],[17,286,247,43],[23,17],
    [54,87,92,137,54],[87,161],[92,263,295,82],[54,224,55,61],[24,13],[19,128],
    [6,41,107,27,112,6],[168,117,136,204,52,241,101,204,117,35,168],[101,35],
    [42,139,149,42],[166,14,296,27],[159,34,177,155,140],[34,60,237],
    [47,1,179,37,88],[37,22],[8,153],[110,4,81,275,282,183,4],[104,49],
    [105,102,221,105],[144,255,122,15,251,255],[118,12,249,270],[171,118],
    [57,174]
  ];
  const labels={1:'天狼星',2:'老人星',3:'南门二',4:'大角星',5:'织女星',6:'五车二',7:'参宿七',8:'南河三',9:'水委一',10:'参宿四',11:'马腹一',12:'牛郎星',13:'十字架二',14:'毕宿五',15:'角宿一',16:'心宿二',17:'北河三',18:'北落师门',20:'天津四',21:'轩辕十四',23:'北河二',46:'北极星'};
  const colors=['#b4d8ff','#c9deff','#e4eeff','#fff9ec','#ffebb2','#ffc185','#ffa375'];

  function sky(canvas,{info,entries,project,precess,highlights},active=0,exportSide=0) {
    const {c,side}=exportSide?{c:canvas.getContext('2d'),side:exportSide}:frame(canvas);
    const half=side/2, font=Math.max(10,side/38), R=Math.max(1,half-1.72*font);
    const u=Math.max(.8,side/420);
    c.save();
    c.translate(half,half);
    const xy=({az,alt})=>{const r=R*(1-alt/90); return [-sin(az)*r,-cos(az)*r];};
    const circle=(x,y,r,style,fill=true)=>{
      c.beginPath(); c.arc(x,y,r,0,tau);
      if(fill) {c.fillStyle=style; c.fill();}
      else {c.strokeStyle=style; c.stroke();}
    };
    const line=(x,y,X,Y)=>{c.moveTo(x,y);c.lineTo(X,Y);};
    const halo=(x,y,r,color)=>{
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color); g.addColorStop(1,'rgba(0,0,0,0)');
      c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2);
    };
    const points=entries.map(p=>{const [x,y]=xy(p);return {...p,x,y};});
    c.save();
    c.beginPath(); c.arc(0,0,R,0,tau); c.clip();
    const space=c.createRadialGradient(0,-R*.4,0,0,0,R*1.26);
    space.addColorStop(0,'#152f48'); space.addColorStop(.6,'#0b1b30'); space.addColorStop(1,'#060f1b');
    circle(0,0,R,space);

    // Project the Milky Way's median plane. Only the diffuse wash is decorative.
    c.globalCompositeOperation='lighter';
    for(let l=0;l<360;l+=2){
      const a=cos(l),b=sin(l),p=project(precess(atan(-.873437*a-.444830*b,-.054876*a+.494109*b),asin(-.483835*a+.746982*b)));
      if(p.alt< -12) continue;
      const [x,y]=xy(p);
      const f=(1+cos(l))/2;
      halo(x,y,R*(.12+.07*f+.038*cos(7*l)),'rgba(84,138,202,'+(.025+.021*f)+')');
      halo(x+R*.03*sin(l*8),y+R*.035*cos(l*5),R*(.036+.049*f),'rgba(185,180,169,.057)');
    }
    c.globalCompositeOperation='source-over';
    c.lineWidth=.65*u;
    for (const h of [30,60]) circle(0,0,R*h/90,'rgba(179,210,231,.19)',false);
    c.strokeStyle='rgba(158,197,219,.15)';
    c.beginPath();
    for(let i=0;i<180;i+=30) line(-R*sin(i),-R*cos(i),R*sin(i),R*cos(i));
    c.stroke();
    c.strokeStyle='rgba(185,219,235,.46)'; c.beginPath();
    for(let i=0;i<360;i+=3){
      const r=R-u*(i%30===0 ? 8 : i%15===0 ? 5 : 2.4);
      line(-r*sin(i),-r*cos(i),-R*sin(i),-R*cos(i));
    }
    c.stroke();

    c.lineWidth=.86*u; c.strokeStyle='rgba(143,202,235,.50)'; c.beginPath();
    for(const ids of figures) for(let j=1;j<ids.length;j++){
      const a=points[ids[j-1]-1],b=points[ids[j]-1];
      if(Math.max(a.alt,b.alt)<0) continue;
      line(a.x,a.y,b.x,b.y);
    }
    c.stroke();
    for (const {x,y,alt,mag,type} of points) {
      if(alt<0) continue;
      const v=u*(.4+1.97*Math.exp(-mag*.42)), col=colors[type]||'#ebf1ff';
      c.globalAlpha=.85+.15*clamp(alt/12);
      if(mag<2.5) halo(x,y,v*5.6,col+'6b');
      if(mag<1.1){
        c.lineWidth=.55*u; c.strokeStyle=col+'b0'; c.beginPath();
        line(x-3*v,y,x+3*v,y); line(x,y-3.4*v,x,y+3.4*v); c.stroke();
      }
      circle(x,y,v,col);
      if(mag<1.6) circle(x,y,v*.63,'#fffefa');
    }
    c.globalAlpha=1;
    c.restore();
    c.lineWidth=.9*u;
    circle(0,0,R,'rgba(170,216,238,.57)',false);
    c.textBaseline='middle'; c.textAlign='center';
    const family='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
    c.font='500 '+font*1.06+'px '+family;
    ['北','东','南','西'].forEach((name,i)=>{
      c.fillStyle=i===0?'#ffbe84':'#b1cbe1';
      c.fillText(name,-sin(i*90)*(R+font),-cos(i*90)*(R+font));
    });
    const occupied=[];
    function caption(name,x,y,gap,accent=false) {
      const size=font*(accent?1.04:1);
      c.font='500 '+size+'px '+family;
      const w=c.measureText(name).width/2+3, h=size*.65+1;
      const dx=gap+w,dy=gap+h;
      for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]) {
        const xx=x+a*dx, yy=y+b*dy;
        if(Math.hypot(Math.abs(xx)+w,Math.abs(yy)+h)>R-3) continue;
        if(occupied.some(([X,Y,W,H])=>Math.abs(X-xx)<W+w&&Math.abs(Y-yy)<H+h)) continue;
        if(points.some(p=>p.mag<1.75&&p.alt>=0&&Math.abs(p.x-xx)<w+1&&Math.abs(p.y-yy)<h+1)) continue;
        occupied.push([xx,yy,w,h]);
        c.lineJoin='round'; c.lineWidth=2.8*u;c.strokeStyle='rgba(6,16,27,.91)';
        c.strokeText(name,xx,yy);
        c.fillStyle=accent?'#ffcd9d':'#d2e2ef'; c.fillText(name,xx,yy);
        return true;
      }
      return false;
    }
    for (const body of ['sun','moon']) {
      const alt=info[body+'Alt'];
      if(alt<0)continue;
      const [x,y]=xy({alt,az:info[body+'Az']});
      const lunar=body==='moon', r=(lunar?7.65:6.5)*u;
      halo(x,y,r*3,lunar?'#ffba865a':'#ffb75491');
      circle(x,y,r,lunar?'#192637':'#ffe5a4');
      if(lunar){
        c.save(); c.translate(x,y);c.rotate(Math.PI-info.moonAz*rad+info.brightLimb);c.scale(r,r);
        c.fillStyle='#ffe4b7'; c.beginPath();
        c.arc(0,0,1,-Math.PI/2,Math.PI/2);
        for(let j=0;j<=45;j++){
          const angle=Math.PI*j/45;
          c.lineTo((1-2*info.lit)*Math.sin(angle),Math.cos(angle));
        }
        c.fill();c.restore();
        circle(x,y,r,'#ffcf9fba',false);
      }
      occupied.push([x,y,r,r]);
      caption(lunar?'月亮':'太阳',x,y,r+u,true);
    }
    let remaining=Math.max(4,Math.min(12,Math.floor(side/51)));
    const best=highlights.map(s=>s.id);
    const targets=[];
    for(const id of new Set([active,...best,46,1,5,12,20,10,4,16,3,6,7,8,15,14,18,2,9,13,11,17,21,23])) {
      if(!id)continue;
      const p=points[id-1];
      if(p.alt<0)continue;
      const focus=id===active, featured=best.includes(id)||focus;
      if(featured){
        c.lineWidth=focus?1.6*u:u*.8;
        circle(p.x,p.y,(focus?12:8)*u,focus?'#ffce87':'#ffdaa775',false);
        if(focus)halo(p.x,p.y,24*u,'#ffbf654f');
      }
      const label=remaining>0&&p.alt>=2&&caption(labels[id],p.x,p.y,(featured?10:5)*u,featured);
      if(label) remaining--;
      targets.push({...p,x:p.x+half,y:p.y+half,label:label?occupied.at(-1):null});
    }
    c.restore();
    return {targets,side};
  }

  return Object.freeze({snapshot,sky,moon,positionSun,positionMoon,horizon,siderealAt,figures,lunarPole,limb});
})();
if(typeof module!=='undefined' && module.exports) module.exports=Astro;
