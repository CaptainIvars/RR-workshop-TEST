// Latvijas svētku dienas: https://likumi.lv/ta/id/72608
// Vienreizējās svētku dienas un Dziesmu svētku noslēgumi jāpievieno,
// kad to oficiālie datumi ir izziņoti (nepieņemam tos pēc piecu gadu cikla).
(function (root) {
  const special = {
    '2013-07-07': 'Vispārējo latviešu Dziesmu un deju svētku noslēguma diena',
    '2018-07-08': 'Vispārējo latviešu Dziesmu un deju svētku noslēguma diena',
    '2018-09-24': 'Pāvesta Franciska pastorālās vizītes Latvijā diena',
    '2023-05-29': 'Latvijas hokeja izlases bronzas medaļas svētku diena',
    '2023-07-09': 'Vispārējo latviešu Dziesmu un deju svētku noslēguma diena',
  };
  const cache = new Map();
  const key = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  function forYear(year) {
    if (cache.has(year)) return cache.get(year);
    const dates = new Map();
    const add = (month, day, name) => dates.set(key(new Date(year, month-1, day, 12)), name);
    [[1,1,'Jaungada diena'],[5,1,'Darba svētki'],[5,4,'Latvijas Republikas Neatkarības atjaunošanas diena'],[6,23,'Līgo diena'],[6,24,'Jāņu diena'],[11,18,'Latvijas Republikas Proklamēšanas diena'],[12,24,'Ziemassvētku vakars'],[12,25,'Pirmie Ziemassvētki'],[12,26,'Otrie Ziemassvētki'],[12,31,'Vecgada diena']].forEach(([m,d,name])=>add(m,d,name));
    // Gregora kalendāra Lieldienu aprēķins (Meeus/Jones/Butcher).
    const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4;
    const f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30;
    const i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
    const month=Math.floor((h+l-7*m+114)/31),day=(h+l-7*m+114)%31+1;
    [[-2,'Lielā Piektdiena'],[0,'Pirmās Lieldienas'],[1,'Otrās Lieldienas'],[49,'Vasarsvētki']].forEach(([offset,name])=>{
      const date=new Date(year,month-1,day+offset,12);dates.set(key(date),name);
    });
    const mayFirst=new Date(year,4,1,12);
    add(5,1+(7-mayFirst.getDay())%7+7,'Mātes diena');
    Object.entries(special).forEach(([date,name])=>{
      if (!date.startsWith(`${year}-`)) return;
      dates.set(date,name);
    });
    cache.set(year,dates);return dates;
  }
  root.RR_HOLIDAYS = { name: date => forYear(Number(date.slice(0,4))).get(date) || null };
})(globalThis);