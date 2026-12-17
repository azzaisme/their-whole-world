float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
float len(V a){return sqrtf(dot(a,a));}
V ab(V a){return {fabsf(a.x),fabsf(a.y),fabsf(a.z)};}
int shapes[100000];
struct Volume{
 V c,d,axis[3],e;
 int type;
 Volume(const Obj&o){
  auto &g=geos[o.g];auto &m=*o.world;
  c=m.mul(g.ctr);type=shapes[o.id];
  for(int i=0;i<3;i++)axis[i]=*(V*)(m.a+i*4);
  d={0,0,0};
  for(int i=0;i<3;i++){
    float s=len(axis[i]);if(s<1e-5f){type=0;return;}
    (&e.x)[i]=s*(&g.ext.x)[i];axis[i]=axis[i]*(1/s);
    d=d+ab(axis[i])*(&e.x)[i];
  }
 }
 float penetration(V p)const{
   p=p-c;
   if(fabsf(p.x)>=d.x||fabsf(p.y)>=d.y||fabsf(p.z)>=d.z)return 0;
   V v=ab({dot(p,axis[0]),dot(p,axis[1]),dot(p,axis[2])});
   V delta=e-v;
   float a=min(delta.x,min(delta.y,delta.z));
   if(a<=0||type==1)return a;
   if(type==2)return (1-len({v.x/e.x,v.y/e.y,v.z/e.z}))*min(e.x,min(e.y,e.z));
   return min(delta.y,(1-len({v.x/e.x,0,v.z/e.z}))*min(e.x,e.z));
 }
};
struct Region{
 int who,id,start,end;
 V c,d;
};
void frame(M view,M proj){
 int n=0;static vector<Region> regions;regions.clear();
 for(auto&o:obj)if(o.id>=0&&o.who){
  const auto&g=geos[o.g];M m=*o.world;int off=n;
  if(o.bones){
   M bones[24];for(int j=0;j<19;j++)bones[j]=m*o.bones[j];
   for(int j=0;j<g.n;j++){
    V a=g.p[j]; const float *idx=g.skin+4*j,*wt=g.w+4*j;
    V p=bones[(int)idx[0]].mul(a)*wt[0];
    for(int k=1;k<4;k++)if(wt[k]>0)p=p+bones[(int)idx[k]].mul(a)*wt[k];
    pts[n++]=p;
   }
  }else for(int j=0;j<g.n;j++)pts[n++]=m.mul(g.p[j]);
  assert(n<cap);
  Box b;for(int j=off;j<n;j++)b.add(pts[j]);
  regions.push_back({o.who,o.id,off,n,(b.h+b.l)*.5f,(b.h-b.l)*.5f});
 }
 for(auto&o:obj)if(o.id>=0&&!o.who&&shapes[o.id]){
  Volume v(o);if(!v.type)continue;
  if(tick==0)fprintf(statlog,"%d,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f\n",o.id,v.c.x,v.c.y,v.c.z,v.e.x,v.e.y,v.e.z);
  if(v.d.y<.009f)continue;
  for(auto &b:regions){
    V q=ab(b.c-v.c)-v.d-b.d;
    if(q.x>0||q.y>0||q.z>0)continue;
    int count=0,deep=-1;float worst=.008f;
    for(int j=b.start;j<b.end;j++){
      float a=v.penetration(pts[j]);if(a>.008f){count++;if(a>worst){worst=a;deep=j;}}
    }
    if(count){
     V a=pts[deep];
     fprintf(events,"%d,%d,%d,%d,%d,%.4f,%.3f,%.3f,%.3f,%d\n",tick,b.who,b.id,o.id,count,worst,a.x,a.y,a.z,deep-b.start);
    }
  }
 }
}
