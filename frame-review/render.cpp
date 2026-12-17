#include <ctime>
#include <algorithm>
#include <vector>
#include <utility>
#include <cstdint>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <sys/mman.h>
#include <unistd.h>
#include <fcntl.h>
#include <sys/stat.h>
using namespace std;
constexpr int W=288,H=162,N=W*H;
struct V{float x,y,z;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(float b)const{return{x*b,y*b,z*b};}
};
V mn(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V mx(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
struct M {
 float a[16];
 V mul(V p)const{return {a[0]*p.x+a[4]*p.y+a[8]*p.z+a[12],a[1]*p.x+a[5]*p.y+a[9]*p.z+a[13],a[2]*p.x+a[6]*p.y+a[10]*p.z+a[14]};}
 M operator*(const M &b)const{
  M q;
  for(int j=0;j<16;j+=4)for(int i=0;i<4;i++)q.a[j+i]=a[i]*b.a[j]+a[i+4]*b.a[j+1]+a[i+8]*b.a[j+2]+a[i+12]*b.a[j+3];
  return q;
 }
};
struct Box{
 V l={1e6,1e6,1e6},h={-1e6,-1e6,-1e6};
 void add(V p){l=mn(l,p);h=mx(h,p);}
 bool intersects(Box b,float g=0)const{return min(h.x,b.h.x)+g>=max(l.x,b.l.x)&&min(h.y,b.h.y)+g>=max(l.y,b.l.y);}
};
struct Geo{
 int n=0;V *p=nullptr,*c=nullptr;vector<int>idx;float *skin=nullptr,*w=nullptr;V ctr,ext;
 void bounds(){Box b;for(int i=0;i<n;i++)b.add(p[i]);ctr=(b.h+b.l)*.5f;ext=b.h-ctr;}
};
struct Obj{int id=-1,g=-1,who=0;V rgb;M *world=nullptr,*bones=nullptr;};
vector<Geo> geos;vector<Obj>obj;
V *pts;const int cap=600000;
float scale;
struct Pix{float front,back;int id;unsigned int color;};
const Pix nothing={-1e5,1e5,-1,0};
Pix layers[4][N],scratch[N];Box regions[4];int used[N],nu;
uint8_t image[N*3],lastImg[N*3];
float zz[N];int prevActor[N],zOwner[N];
struct Metric{int cnt=0;float peak=0.0;void hit(float d){if(d>.004){++cnt;peak=max(peak,d);}}};
struct Stat{int pixels=0,seen=0,edge=0,front=0; float x=0,y=0;int lx=W,hx=-1,ly=H,hy=-1;};
V color(V c){return {min(239.f,sqrtf(max(0.f,c.x))*230+17),min(239.f,sqrtf(max(0.f,c.y))*230+17),min(239.f,sqrtf(max(0.f,c.z))*230+17)};}
unsigned int rgb(V c,float q){
 return (unsigned int)(c.x*q)|((unsigned int)(c.y*q)<<8)|((unsigned int)(c.z*q)<<16);
}
template<bool actor>
inline void tri(V a,V b,V c,Pix* dst,int id,V col){
 float l=min(a.x,min(b.x,c.x)),h=max(a.x,max(b.x,c.x));
 int x0=max(0,(int)ceilf(l)),x1=min(W-1,(int)floorf(h));
 if(x0>x1)return;
 int y0=max(0,(int)ceilf(min(a.y,min(b.y,c.y)))),y1=min(H-1,(int)floorf(max(a.y,max(b.y,c.y))));
 if(y0>y1)return;
 V A=b-a,B=c-a;
 float det=A.x*B.y-A.y*B.x;
 if(fabsf(det)<1e-7)return;
 float inv=1/det;
 float du=B.y*inv,dv=-A.y*inv,uy=-B.x*inv,vy=A.x*inv;
 float dx=du*A.z+dv*B.z,dy=uy*A.z+vy*B.z;
 float light=.74f+.31f*(1+.39f*dx+.73f*dy)/sqrtf(1.f+dx*dx+dy*dy);
 if(!actor)light*=.68f;
 unsigned int shade=rgb(col,light);
 for(int y=y0;y<=y1;y++){
  float u=(x0-a.x)*du+(y-a.y)*uy,v=(x0-a.x)*dv+(y-a.y)*vy;
  int start=y*W+x0;
  for(int x=x0;x<=x1;x++,u+=du,v+=dv,start++){
   if(u<-.00001f||v<-.00001f||u+v>1.00001f)continue;
   float z=a.z+u*A.z+v*B.z;Pix &q=dst[start];
   if(!actor&&q.id==-1)used[nu++]=start;
   q.back=min(q.back,z);
   if(z>q.front){q.front=z;q.id=id;q.color=shade;}
  }
 }
}
M view;
FILE *events,*statlog;
int tick;
void draw(const Obj &o){
 const auto&g=geos[o.g]; const M m=view*(*o.world);
 const int w=o.who;
 if(!w){
   V c=m.mul(g.ctr),e=g.ext;
   float x=fabsf(m.a[0])*e.x+fabsf(m.a[4])*e.y+fabsf(m.a[8])*e.z;
   float y=fabsf(m.a[1])*e.x+fabsf(m.a[5])*e.y+fabsf(m.a[9])*e.z;
   if(c.x+x<0||c.y+y<0||c.x-x>=W||c.y-y>=H)return;
   Box b={c-V{x,y,0},c+V{x,y,0}};
   if(!b.intersects(regions[1],9)&&!b.intersects(regions[2],9)&&!b.intersects(regions[3],9))return;
   if(x<.34f&&y<.34f)return;
 }
 if(o.bones){
  M bones[24];for(int j=0;j<19;j++)bones[j]=m*o.bones[j];
  for(int j=0;j<g.n;j++){
   V a=g.p[j]; const float *idx=g.skin+4*j,*wt=g.w+4*j;
   V p=bones[(int)idx[0]].mul(a)*wt[0];
   for(int k=1;k<4;k++)if(wt[k]>0)p=p+bones[(int)idx[k]].mul(a)*wt[k];
   pts[j]=p;
  }
 }else for(int j=0;j<g.n;j++)pts[j]=m.mul(g.p[j]);
 if(w){for(int j=0;j<g.n;j++)regions[w].add(pts[j]);}
 const auto&ix=g.idx;
 auto *dst=w?layers[w]:scratch; nu=0;
 V col=color(o.rgb);
 for(int j=0;j<int(ix.size());j+=3){
  int id=ix[j];V a=pts[id],b=pts[ix[j+1]],c=pts[ix[j+2]];
  if(w)tri<true>(a,b,c,dst,o.id,g.c?g.c[id]:col);
  else tri<false>(a,b,c,dst,o.id,col);
 }
 if(w)return;
 Metric overlap[4];int hide[4]={};
 for(int k=0;k<nu;k++){
  int j=used[k];auto s=scratch[j];scratch[j]=nothing;
  for(int u=1;u<=3;u++){
   auto &a=layers[u][j];if(a.id<0)continue;
   if(s.front>a.front)hide[u]++;
   float cross=min(s.front,a.front)-max(s.back,a.back);
   if(cross>0)overlap[u].hit(cross/scale);
  }
  auto &e=layers[0][j];if(s.front>e.front)e=s;
 }
 for(int u=1;u<=3;u++){
  auto a=overlap[u];
  if(a.cnt>=1||hide[u]>=10)fprintf(events,"%d,%d,%d,%d,%.4f,%d\n",tick,u,o.id,a.cnt,a.peak,hide[u]);
 }
}
void frame(M v,M p){
 scale=p.a[5]*(H/2);
 for(int j=0;j<16;j++){if(j%4==0)v.a[j]*=scale;if(j%4==1)v.a[j]*=-scale;if(j%4==2)v.a[j]*=scale;}
 v.a[12]+=W*.5f-.5f;v.a[13]+=H*.5f-.5f;view=v;
 for(int j=0;j<4;j++){fill(layers[j],layers[j]+N,nothing);regions[j]=Box();}
 for(auto &o:obj)if(o.id>=0&&o.who)draw(o);
 for(auto &o:obj)if(o.id>=0&&!o.who)draw(o);
 Metric touch[4][4];Stat stats[4];
 int delta=0,fg=0,active=0;long long diff=0;
 for(int j=0;j<N;j++){
  const int x=j%W,y=j/W;
  int who=0;
  for(int i=1;i<=3;i++){
   auto &a=layers[i][j];if(a.id<0)continue;
   if(a.front>layers[who][j].front)who=i;
   auto&s=stats[i];s.pixels++;s.x+=x;s.y+=y;
   s.lx=min(s.lx,x);s.ly=min(s.ly,y);s.hx=max(s.hx,x);s.hy=max(s.hy,y);
   if(x==0||x==W-1||y==0||y==H-1)s.edge++;
   for(int k=i+1;k<=3;k++){auto&b=layers[k][j];if(b.id>=0)touch[i][k].hit((min(a.front,b.front)-max(a.back,b.back))/scale);}
  }
  if(who)stats[who].seen++;
  auto &surface=layers[who][j];
  unsigned int color=surface.id<0?0x2f2420:surface.color;
  image[j*3]=color;image[j*3+1]=color>>8;image[j*3+2]=color>>16;
  if(who||prevActor[j]){
   active++;
   if(who!=prevActor[j])delta++;
   for(int i=3*j;i<3*j+3;i++)diff+=abs((int)image[i]-lastImg[i]);
  }
  prevActor[j]=who;
 }
 memcpy(lastImg,image,N*3);
 fprintf(statlog,"%d,%.3f,%d,%d,%lld",tick,scale,active,delta,diff);
 for(int i=1;i<=3;i++){
   auto &s=stats[i];float d=max(1,s.pixels);
   fprintf(statlog,",%d,%d,%d,%.1f,%.1f,%d,%d,%d,%d",s.pixels,s.seen,s.edge,s.x/d,s.y/d,s.lx,s.ly,s.hx,s.hy);
 }
 for(int i=1;i<=3;i++)for(int j=i+1;j<=3;j++)fprintf(statlog,",%d,%.4f",touch[i][j].cnt,touch[i][j].peak);
 fputc('\n',statlog);
 if(!getenv("NOIMG"))fwrite(image,sizeof(image),1,stdout);
}
int main(int argc,char**argv){
 int fd=open(argv[1],O_RDONLY);struct stat st;fstat(fd,&st);
 auto k=(float*)mmap(NULL,st.st_size,PROT_READ|PROT_WRITE,MAP_PRIVATE,fd,0);auto end=k+st.st_size/4;
 pts=new V[cap];
 events=fopen(argv[2],"w");statlog=fopen(argv[3],"w");
 fill(scratch,scratch+N,nothing);
 while(k<end){
  int op=*k++;
  if(op==-1){
   int id=*k++,n=*k++,ni=*k++,co=*k++,sk=*k++;
   assert(id==geos.size()&&n<cap);
   geos.emplace_back();Geo &g=geos.back();g.n=n;
   g.p=(V*)k;k+=3*n;
   g.idx.resize(ni?ni:n);for(int j=0;j<(int)g.idx.size();j++)g.idx[j]=ni?int(*k++):j;
   if(co){g.c=(V*)k;k+=3*n;for(int j=0;j<n;j++)g.c[j]=color(g.c[j]);}
   if(sk){g.skin=k;k+=4*n;g.w=k;k+=4*n;}
   g.bounds();
  }else if(op==-2){int id=*k++;auto &g=geos[id];g.p=(V*)k;k+=3*g.n;g.bounds();}
  else if(op==-3){
   int i=*k++;if(obj.size()<=i)obj.resize(i+1);
   auto&o=obj[i];o.id=i;o.g=*k++;o.who=*k++;o.rgb=*(V*)k;k+=3;
   int nb=*k++;o.world=(M*)k;k+=16;o.bones=nb?(M*)k:nullptr;k+=16*nb;
  }else if(op==-4){int i=*k++;obj[i].id=-1;}
  else if(op==-5){
   tick=*k++;M v=*(M*)k;k+=16;M p=*(M*)k;k+=16;
   frame(v,p);
   if(getenv("STOP")&&tick>=atoi(getenv("STOP")))break;
  }else {fprintf(stderr,"Invalid %d\n",op);return 1;}
 }
 fprintf(stderr,"%s %d frames %.1fs\n",argv[1],tick+1,double(clock())/CLOCKS_PER_SEC);
}
