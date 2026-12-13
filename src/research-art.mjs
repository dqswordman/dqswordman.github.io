// Original editorial illustrations for the selected projects. They are not data plots.
const repeat = (n, draw) => Array.from({length: n}, (_, i) => draw(i)).join('');
const round = n => +n.toFixed(1);
const dot = (x,y,r,paint) => `<circle cx="${round(x)}" cy="${round(y)}" r="${r}" fill="${paint}"/>`;
const stroke = (d, color, width=1, opacity=1) =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" opacity="${opacity}"/>`;
const red = '#b94d2b', green = '#204d40';
function plate(background, ink, drawing) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 154" fill="none">
    <defs><pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">${dot(7,7,.75,ink)}</pattern></defs>
    <rect width="420" height="154" fill="${background}"/>
    <rect width="420" height="154" fill="url(#dots)" opacity=".23"/>
    ${drawing}</svg>`;
}
function passages() {
  const lines = repeat(31,i=>{
    const y = 5 + 4.9*i;
    return stroke(`M-10 ${round(y)}C75 ${round(y-48)} 92 ${round(153-i*3.6)} 173 ${round(130-i*3.5)}S295 ${round(i*3-48)} 430 ${round(y+12)}`,green,.83,.3+i*.015);
  });
  const layers = repeat(4,i=>{
    const x=145+26*i,y=38+3*i;
    return `<g transform="translate(${x} ${y}) skewY(-10)">
      <rect width="64" height="77" rx="2" fill="${i===3?'#fbf7e7':'#e2ecde'}" stroke="${green}" stroke-width="1.4"/>
      ${repeat(6,j=>stroke(`M9 ${28+7*j}h${j===5?24:43}`,green,1,.7))}
      ${stroke('M9 13h18',i===3?red:green,3)}</g>`;
  });
  return plate('#e1ebdf',green,lines+layers+dot(288,54,5,red)+dot(123,97,3,green));
}
function structure() {
  const ink='#815f37';
  const levels=[1,2,4,8,16,32], x=[44,107,171,240,308,375];
  const at=(n,i)=>round(77+(i-(n-1)/2)*(n===2?70:n===4?36:142/n));
  let paths='', nodes='';
  for(let j=0;j<levels.length;j++) {
    const n=levels[j];
    for(let i=0;i<n;i++){
      const y=at(n,i),left=x[j],hot=i===[0,0,1,2,4,9][j];
      if(j) {
        const from=at(n/2,Math.floor(i/2)),start=x[j-1],mid=(start+left)/2;
        paths+=stroke(`M${start} ${from}C${mid} ${from} ${mid} ${y} ${left} ${y}`,hot?red:ink,hot?1.9:1.1,hot?1:.68);
      }
      nodes+=dot(left,y,[6,5.5,4.8,3.5,2.6,1.6][j],hot?red:ink);
      if(hot && (j===1||j===3)) nodes+=`<circle cx="${left}" cy="${y}" r="11" stroke="${red}" opacity=".42"/>`;
    }
  }
  return plate('#f2e8d7',ink,paths+nodes);
}
function paired() {
  const ink='#275863';
  const flow=(i,flip)=>{
    const y=flip?154-i:i;
    return `M-15 ${y} C80 ${y+7} 84 ${154-y} 149 ${154-y} S236 ${y} 289 ${y} S375 ${154-y} 435 ${154-y}`;
  };
  const lines=repeat(22,i=>stroke(flow(13+i*2,false),ink,.85,.7)+stroke(flow(13+i*2,true),ink,.8,.52));
  const pair=stroke(flow(34,true),red,2.2)+stroke(flow(34,false),ink,2.2);
  return plate('#e1eaed',ink,lines+pair+[[149,34,red],[149,120,ink],[289,34,ink],[289,120,red]].map(([x,y,c])=>
    dot(x,y,7,'#f6f7ed')+dot(x,y,5,c)).join(''));
}
export const researchArt = {
  'decision-sufficiency': passages(),
  'program-structure-certificates': structure(),
  'pair-id': paired(),
};
