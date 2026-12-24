/**
 * Los sombreadores del mar (GLSL ES 3.00): qué color tiene cada punto.
 * El cielo es una sola función compartida: el agua lo refleja con la misma.
 */

const COMUN = `#version 300 es
precision highp float;
uniform vec3 uCam;
uniform vec4 uRayo;      // centro (xy) y mitad (zw) de lo que abarca la cámara
uniform vec3 uDer;
uniform vec3 uAde;
uniform vec4 uMarco;     // x, y, ancho, alto del dibujo, en píxeles
uniform vec4 uLente;     // centro y radio del catalejo; w = encendido
uniform float uT;
uniform vec3 uC0;        // cenit
uniform vec3 uC1;        // alto
uniform vec3 uC2;        // bajo
uniform vec3 uC3;        // horizonte
uniform vec3 uSol;       // dirección
uniform vec4 uSolC;      // color y tamaño del disco
uniform float uNiebla;
uniform sampler2D uRizos;
void recortar(){ if(uLente.w>.5 && distance(gl_FragCoord.xy,uLente.xy)>uLente.z) discard; }
vec3 cielo(vec3 d){
  float h=max(d.y,0.);
  float lado=smoothstep(.62,.99,dot(normalize(d.xz+1e-4),normalize(uSol.xz)));
  vec3 c=mix(mix(mix(uC2,uC1,.42),uC3,lado),mix(mix(uC1,uC2,.25),uC2,lado),smoothstep(0.,.11,h));
  c=mix(c,uC1,smoothstep(.03,.27,h));
  c=mix(c,uC0,smoothstep(.17,.62,h));
  float s=max(dot(d,uSol),0.);
  return c+uSolC.rgb*(pow(s,7.)*.14+pow(s,48.)*.30);
}
`;

export const VERT_PANTALLA = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,.9999,1.); }`;

/** Cielo del mar en superficie: degradado, sol, nubes y estrellas. */
export const FRAG_CIELO = `${COMUN}
uniform float uEstrellas;
uniform float uNubes;
uniform vec4 uHaz;       // faro: dirección horizontal (xy), altura del rayo, fuerza
out vec4 o;
float azar(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){
  recortar();
  vec2 n=(gl_FragCoord.xy-uMarco.xy)/uMarco.zw*2.-1.;
  vec2 q=uRayo.xy+n*uRayo.zw;
  vec3 d=normalize(uAde+uDer*q.x+vec3(0.,1.,0.)*q.y);
  vec3 c=cielo(d);
  float s=dot(d,uSol);
  float borde=cos(uSolC.w);
  float disco=smoothstep(borde-uSolC.w*uSolC.w*.09,borde+uSolC.w*uSolC.w*.09,s);
  float az=atan(dot(d,uDer),dot(d,uAde));
  float alt=d.y;
  // Nubes en franjas largas, encendidas por debajo.
  if(alt>0.){
    vec2 uv=vec2(az*.42+uT*.0011,alt*2.3);
    float a=texture(uRizos,uv).a*.65+texture(uRizos,uv*2.7+.31).a*.35;
    float b=texture(uRizos,uv+vec2(.004,-.028)).a*.65+texture(uRizos,(uv+vec2(.004,-.028))*2.7+.31).a*.35;
    float zona=smoothstep(.0,.05,alt)*smoothstep(.62,.16,alt);
    float nube=smoothstep(.50,.72,a)*zona*uNubes;
    float brillo=clamp((a-b)*5.+.45,0.,1.);
    vec3 cn=mix(mix(uC1,uC0,.35),uC3+uSolC.rgb*.22,brillo*exp(-alt*3.2));
    disco*=1.-nube*.75;
    c=mix(c,cn,nube*.82);
  }
  vec3 cara=min(uSolC.rgb*1.5+.22,vec3(1.));
  if(uEstrellas>0.){
    // De noche el disco es la luna: crema, con sus mares y un halo.
    vec3 lx=normalize(cross(uSol,vec3(0.,1.,0.))), ly=cross(lx,uSol);
    vec2 m=vec2(dot(d,lx),dot(d,ly))/uSolC.w;
    float r2=dot(m,m);
    float mares=smoothstep(.44,.62,texture(uRizos,m*.085+vec2(.37,.12)).a);
    cara=mix(vec3(1.,.965,.885),vec3(.80,.735,.83),mares*.6)*(1.-.14*min(r2,1.));
    c+=vec3(.50,.40,.66)*exp(-max(sqrt(r2)-1.,0.)*.95)*.34*step(0.,s);
  }
  c=mix(c,cara,disco);
  if(uEstrellas>0. && alt>.12){
    vec2 g=vec2(az,alt)*62.;
    vec2 id=floor(g);
    float r=azar(id);
    float e=smoothstep(.09*fract(r*91.)+.03,0.,length(fract(g)-.5-(vec2(fract(r*17.),fract(r*53.))-.5)*.7));
    c+=vec3(.95,.9,1.)*e*step(.80,r)*(.55+.45*sin(uT*(.6+r*2.)+r*40.))*smoothstep(.12,.42,alt)*uEstrellas*(1.-disco);
  }
  o=vec4(c,1.);
}`;

/** Bajo el agua: luz que baja en rayos desde la superficie, y abajo lo hondo. */
export const FRAG_HONDO = `${COMUN}
uniform vec3 uFoco;      // de dónde baja la luz, en pantalla (xy) y su fuerza
out vec4 o;
void main(){
  vec2 n=(gl_FragCoord.xy-uMarco.xy)/uMarco.zw;
  float asp=uMarco.z/uMarco.w;
  vec2 p=vec2((n.x-uFoco.x)*asp,uFoco.y-n.y);
  float a=atan(p.x,p.y);
  float r=length(p);
  float y=1.-n.y;
  vec3 c=mix(uC2,uC1,smoothstep(-.05,.5,y));
  c=mix(c,uC0,smoothstep(.35,1.05,y));
  c=mix(c,uC3,exp(-r*2.1)*.62);
  float ray=texture(uRizos,vec2(a*.62+uT*.006,uT*.004)).a*texture(uRizos,vec2(a*1.55-uT*.009,.4+uT*.003)).a;
  ray=smoothstep(.20,.52,ray)*exp(-r*1.15)*smoothstep(1.75,.3,abs(a));
  c+=uSolC.rgb*ray*.52*uFoco.z;
  // El techo de agua, visto desde abajo.
  float techo=smoothstep(.20,.0,y);
  if(techo>0.){
    vec2 w=vec2((n.x-.5)*asp/(y+.07),1./(y+.07))*.10;
    float k=texture(uRizos,w+uT*.010).b*.5+texture(uRizos,w*1.9-uT*.013).b*.5;
    c+=mix(uC3,uSolC.rgb,.4)*pow(k,3.)*techo*1.15*exp(-abs(p.x)*.85);
  }
  o=vec4(c,1.);
}`;

export const VERT_AGUA = `#version 300 es
precision highp float;
layout(location=0) in vec2 aP;
uniform mat4 uVP;
uniform vec3 uCam;
uniform vec4 uAbanico;   // ángulo del centro, mitad del abanico, distancia mínima, máxima
uniform vec4 uOla[5];    // dirección (xy) por número de onda, velocidad, altura
uniform float uT;
out vec3 vP;
out vec2 vG;
void main(){
  float ang=uAbanico.x+aP.x*uAbanico.y;
  float d=uAbanico.z*pow(uAbanico.w/uAbanico.z,aP.y);
  vec2 xz=uCam.xz+vec2(sin(ang),-cos(ang))*d;
  float f=1.-smoothstep(120.,420.,d);
  float h=0.; vec2 g=vec2(0.);
  for(int i=0;i<5;i++){
    float q=dot(uOla[i].xy,xz)+uOla[i].z*uT;
    h+=uOla[i].w*sin(q);
    g+=uOla[i].xy*uOla[i].w*cos(q);
  }
  vP=vec3(xz.x,h*f,xz.y); vG=g*f;
  gl_Position=uVP*vec4(vP,1.);
}`;

export const FRAG_AGUA = `${COMUN}
in vec3 vP;
in vec2 vG;
uniform vec3 uHondo;
uniform vec3 uClaro;
uniform float uRizado;
uniform vec4 uSplash[6]; // x, z, edad, fuerza
uniform vec4 uBarco;     // x, z, coseno y seno de su rumbo
uniform float uEstela;   // largo de la estela (0 = no hay barco)
uniform sampler2D uEspejo;
uniform float uHayEspejo;
uniform vec4 uHaz;
out vec4 o;
void main(){
  recortar();
  vec3 v=uCam-vP;
  float dist=length(v);
  v/=dist;
  vec2 p=vP.xz;
  vec2 a=texture(uRizos,p*.021+uT*vec2(.0065,.004)).rg-.5;
  vec2 b=texture(uRizos,p*.073+uT*vec2(-.011,.008)).rg-.5;
  vec2 c=texture(uRizos,p*.26+uT*vec2(.021,.027)).rg-.5;
  float cerca=1./(1.+dist*.012);
  vec2 g=vG+(a*.62+b*.55+c*.42*cerca)*uRizado;
  float espuma=0.;
  float grano=texture(uRizos,p*.31+uT*.013).a*.6+texture(uRizos,p*.93-uT*.02).b*.4;
  for(int i=0;i<6;i++){
    vec4 s=uSplash[i];
    if(s.w<=0.) continue;
    vec2 e=p-s.xy; float r=length(e)+1e-3;
    float vida=s.w*exp(-s.z*1.15);
    float an=exp(-pow((r-s.z*2.3)/(.28+s.z*.22),2.));
    g+=e/r*an*vida*.8;
    espuma+=(an*.75+exp(-r*r*.7)*exp(-s.z*1.4)*1.5)*vida*smoothstep(.34,.66,grano+.1);
  }
  if(uEstela>0.){
    vec2 e=p-uBarco.xy;
    float l=dot(e,-uBarco.zw);
    float w=abs(dot(e,vec2(-uBarco.w,uBarco.z)));
    float atras=smoothstep(-.5,2.,l)*smoothstep(uEstela,uEstela*.2,l);
    float brazo=exp(-pow((w-(.9+max(l,0.)*.20))/(.35+max(l,0.)*.035),2.))*atras;
    float centro=smoothstep(1.5+l*.05,.0,w)*atras*.55;
    float casco=smoothstep(1.35,.0,abs(length(vec2(l/6.9,w/1.75))-1.)*4.)*.75;
    espuma+=(brazo+centro+casco)*smoothstep(.36,.7,grano);
    g+=vec2(-uBarco.w,uBarco.z)*brazo*.25;
  }
  vec3 n=normalize(vec3(-g.x,1.,-g.y));
  float f=.025+.975*pow(1.-max(dot(n,v),0.),5.);
  f=min(f,.92);
  vec3 r=reflect(-v,n); r.y=abs(r.y)+.012;
  r=normalize(r);
  vec3 ref=cielo(r);
  if(uHayEspejo>.5){
    vec2 q=(gl_FragCoord.xy-uMarco.xy)/uMarco.zw;
    q+=vec2(g.x*.035,-abs(g.y)*.05)*(.35+cerca);
    vec4 e=texture(uEspejo,q);
    ref=mix(ref,e.rgb/max(e.a,.001),e.a*.86);
  }
  vec3 agua=mix(uHondo,uClaro,clamp(vP.y*.75+.32+g.x*.25,0.,1.));
  agua+=uSolC.rgb*pow(max(dot(-v,normalize(vec3(uSol.x,.02,uSol.z))),0.),5.)*max(vP.y+.16,0.)*.38;
  vec3 col=mix(agua,ref,f);
  float s=max(dot(r,uSol),0.);
  // El destello pierde fuerza junto a la cámara: ahí la ola es lisa y grande y
  // el reflejo se volvía una mancha blanca.
  col+=uSolC.rgb*(pow(s,420.)*3.4*smoothstep(4.,34.,dist)+pow(s,70.)*.42*smoothstep(1.,18.,dist));
  col=mix(col,mix(uC2,vec3(1.,.95,.98),.68),clamp(espuma+smoothstep(.52,.95,vP.y*1.1+grano*.42-.05)*.55*cerca,0.,.92));
  // La luz del faro sobre el agua.
  if(uHaz.w>0.){
    vec2 e=normalize(p-uHaz.xy);
    float k=pow(max(dot(e,vec2(cos(uHaz.z),sin(uHaz.z))),0.),260.);
    col+=vec3(1.,.82,.52)*k*uHaz.w*(.25+f)*.75*(.4+grano);
  }
  vec3 lejos=cielo(normalize(vec3(-v.x,.004,-v.z)));
  col=mix(col,lejos,1.-exp(-dist*uNiebla));
  o=vec4(col,1.);
}`;

/** Barco y costa. */
export const VERT_SOLIDO = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP;
layout(location=1) in vec3 aN;
layout(location=2) in vec3 aC;
layout(location=3) in float aM;
layout(location=4) in vec2 aU;
uniform mat4 uVP;
uniform mat4 uM;
uniform float uT;
uniform float uEspejado;
out vec3 vP; out vec3 vN; out vec3 vC; out vec2 vU; flat out float vM;
void main(){
  vec3 p=aP;
  if(aM>3.5){ p.z+=sin(aU.x*7.-uT*6.)*.24*aU.x; p.y+=sin(aU.x*5.-uT*4.4)*.09*aU.x; }
  else if(aM>.5&&aM<2.5){ p.x+=sin(uT*1.1+aU.y*3.)*.035*sin(aU.x*3.14); }
  vec4 w=uM*vec4(p,1.);
  if(uEspejado>.5) w.y=-w.y;
  vP=w.xyz; vN=mat3(uM)*aN; vC=aC; vU=aU; vM=aM;
  gl_Position=uVP*w;
}`;

export const FRAG_SOLIDO = `${COMUN}
in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vU; flat in float vM;
uniform sampler2D uLogo;
uniform float uHayLogo;
uniform float uEspejado;
uniform float uLuz;      // cuánta luz del cielo recibe
uniform float uNieblaS;
out vec4 o;
void main(){
  recortar();
  if(uEspejado>.5 && vP.y>.12) discard;
  vec3 v=uCam-vP; float dist=length(v); v/=dist;
  if(uEspejado>.5) v.y=-v.y; // el reflejo se ilumina como el original
  vec3 n=normalize(vN);
  float nl=dot(n,uSol);
  if(dot(n,v)<0.) { n=-n; }
  vec3 base=vC;
  float al=1.;
  if(vM>1.5&&vM<2.5&&uHayLogo>.5){
    // La marca entera, con sus proporciones (512 x 282) sobre la vela (5,8 x 4).
    vec2 q=(vec2(1.-vU.x,1.-vU.y)-vec2(.5,.52))/vec2(.82,.655)+.5;
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
      vec4 l=texture(uLogo,q);
      vec3 t=l.rgb/max(l.a,.01);
      float naranja=smoothstep(.12,.4,t.r-t.b);
      base=mix(base,mix(vec3(.23,.11,.52),vec3(.96,.42,.08),naranja),l.a);
    }
  }
  vec3 arriba=mix(uC1,uC2,.55)*1.05;
  vec3 abajo=mix(uC0,uC1,.4)*.62;
  vec3 col=base*(mix(abajo,arriba,n.y*.5+.5)*uLuz+uSolC.rgb*max(dot(n,uSol),0.)*.95);
  if(vM>.5&&vM<2.5){
    // Las velas dejan pasar el sol.
    float t=max(-dot(n,uSol),0.);
    float arruga=.90+.10*sin(vU.x*26.+sin(vU.y*7.)*2.)*(1.-vU.y);
    col=base*(mix(abajo,arriba,.72)*uLuz*1.05+uSolC.rgb*(t*.78+max(dot(n,uSol),0.)*.7))*arruga;
  } else if(vM>2.5&&vM<3.5){
    col=base*1.45;
  } else if(vM>3.5){
    col=base*(.55*uLuz+.62);
  } else {
    // Relleno frío desde quien mira: el casco no queda en sombra cerrada.
    col+=base*vec3(.62,.5,1.)*max(dot(n,normalize(v+vec3(-.35,.5,0.))),0.)*.34*uLuz;
    float borde=pow(1.-max(dot(n,v),0.),3.);
    col+=uSolC.rgb*borde*max(dot(-v,uSol),0.)*.55;
  }
  vec3 lejos=cielo(normalize(vec3(-v.x,max(-v.y,.012),-v.z)));
  if(vM<2.5||vM>3.5) col=mix(col,lejos,1.-exp(-dist*uNieblaS));
  o=vec4(col*al,al);
}`;

/** El delfín, doblado sobre su columna. */
export const VERT_DELFIN = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP;
layout(location=1) in vec3 aN;
uniform mat4 uVP;
uniform vec3 uEsp[12];
uniform vec3 uLado;
uniform float uL;
uniform float uEspejado;
out vec3 vP; out vec3 vN; out vec3 vR;
vec3 pt(int i){ return uEsp[clamp(i,0,11)]; }
void main(){
  float s=clamp(aP.x,0.,1.)*11.;
  int k=min(int(floor(s)),10);
  float t=s-float(k);
  vec3 p1=pt(k),p2=pt(k+1);
  vec3 m1=(p2-(k==0?p1-(p2-p1):pt(k-1)))*.5;
  vec3 m2=((k==10?p2+(p2-p1):pt(k+2))-p1)*.5;
  float t2=t*t,t3=t2*t;
  vec3 c=(2.*t3-3.*t2+1.)*p1+(t3-2.*t2+t)*m1+(-2.*t3+3.*t2)*p2+(t3-t2)*m2;
  vec3 d=(6.*t2-6.*t)*p1+(3.*t2-4.*t+1.)*m1+(-6.*t2+6.*t)*p2+(3.*t2-2.*t)*m2;
  vec3 T=normalize(d);
  vec3 S=normalize(uLado-T*dot(uLado,T));
  vec3 U=cross(S,-T);
  c+=T*(aP.x-clamp(aP.x,0.,1.))*uL;
  vec3 w=c+U*aP.y*uL+S*aP.z*uL;
  vec3 n=T*aN.x+U*aN.y+S*aN.z;
  if(uEspejado>.5) w.y=-w.y;
  vP=w; vN=n; vR=aP;
  gl_Position=uVP*vec4(w,1.);
}`;

export const FRAG_DELFIN = `${COMUN}
in vec3 vP; in vec3 vN; in vec3 vR;
uniform float uHondura;  // 1 = bajo el agua
uniform float uEspejado;
uniform float uLuz;
uniform vec3 uLomo;
uniform vec3 uPanza;
out vec4 o;
void main(){
  recortar();
  if(uEspejado>.5 && vP.y>.05) discard;
  vec3 v=uCam-vP; float dist=length(v); v/=dist;
  if(uEspejado>.5) v.y=-v.y;
  vec3 n=normalize(vN);
  if(dot(n,v)<0.) n=-n;
  float y=vR.y+sin(vR.x*9.)*.008;
  float aleta=step(.104,abs(vR.z))+step(.104,vR.y)+step(1.0,vR.x);
  float panza=(1.-smoothstep(-.052,.004,y))*(1.-min(aleta,1.));
  float capa=smoothstep(.028,.064,y);
  vec3 base=mix(mix(uLomo*1.42+.035,uLomo,capa),uPanza,panza);
  // Ojo y boca.
  vec3 e=vec3(vR.x-.134,vR.y-.006,(abs(vR.z)-.046)*.5);
  float ojo=smoothstep(.0078,.0062,length(e));
  float yb=-.007-.10*max(vR.x-.02,0.)*step(vR.x,.09)-.007*step(.09,vR.x)+max(vR.x-.09,0.)*.34;
  float boca=smoothstep(.0026,.0010,abs(vR.y-yb))*step(vR.x,.118)*step(.012,vR.x)*step(.006,abs(vR.z));
  base=mix(base,uLomo*.28,max(ojo,boca*.75));
  vec3 r=reflect(-v,n);
  float fr=min(pow(1.-max(dot(n,v),0.),4.),.55);
  vec3 col;
  if(uHondura>.5){
    vec3 luz=normalize(vec3(uSol.x*.5,1.,.35));
    float k=texture(uRizos,vP.xz*.30+uT*vec2(.03,.021)).b*texture(uRizos,vP.xz*.47-uT*vec2(.024,.03)).b;
    float cau=smoothstep(.22,.52,k)*max(n.y,0.);
    col=base*(mix(mix(uC1,uC2,.35),mix(uC3,vec3(1.),.32),n.y*.5+.5)*uLuz*1.12+uSolC.rgb*(max(dot(n,luz),0.)*.62+cau*1.25));
    col+=mix(uC2,uC3,.75)*fr*.8*max(n.y+.45,0.);
    col=mix(col,mix(uC1,uC2,clamp(.42+vP.y*.05,0.,1.)),1.-exp(-dist*uNiebla));
  } else {
    vec3 arriba=mix(uC1,uC2,.55)*1.12;
    vec3 abajo=mix(uC0,uC1,.35)*.72;
    col=base*(mix(abajo,arriba,n.y*.5+.5)*uLuz+uSolC.rgb*max(dot(n,uSol),0.)*.9);
    col+=cielo(normalize(vec3(r.x,abs(r.y),r.z)))*(.045+fr*.55);
    col+=uSolC.rgb*(pow(max(dot(r,uSol),0.),36.)*.9+fr*max(dot(-v,uSol),0.)*1.1);
    vec3 lejos=cielo(normalize(vec3(-v.x,.01,-v.z)));
    col=mix(col,lejos,1.-exp(-dist*uNiebla));
  }
  col+=vec3(1.)*smoothstep(.0026,.0012,length(e-vec3(-.0018,.0026,0.)))*ojo;
  o=vec4(col,1.);
}`;

/** Gotas, burbujas y ondas de sonar. */
export const VERT_GOTAS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aP;   // posición y tamaño
layout(location=1) in vec2 aV;   // opacidad y clase (0 gota, 1 burbuja, 2 anillo)
uniform mat4 uVP;
uniform float uEscala;
out vec2 vV;
void main(){
  gl_Position=uVP*vec4(aP.xyz,1.);
  gl_PointSize=clamp(aP.w*uEscala/gl_Position.w,1.,aV.y>1.5?900.:64.);
  vV=aV;
}`;

export const FRAG_GOTAS = `#version 300 es
precision highp float;
in vec2 vV;
uniform vec4 uLente;
uniform vec3 uTono;
uniform vec3 uTono2;
out vec4 o;
void main(){
  if(uLente.w>.5 && distance(gl_FragCoord.xy,uLente.xy)>uLente.z) discard;
  float r=length(gl_PointCoord-.5)*2.;
  if(r>1.) discard;
  float a; vec3 c=uTono;
  if(vV.y<.5) a=pow(1.-r,1.4);
  else if(vV.y<1.5) a=smoothstep(.62,.9,r)*smoothstep(1.,.92,r)*.9+smoothstep(.35,.0,length(gl_PointCoord-vec2(.35,.33))*2.6)*.7;
  else { a=smoothstep(.95,.985,r)*smoothstep(1.,.988,r); c=uTono2; }
  a*=vV.x;
  o=vec4(c*a,a);
}`;

/** El haz del faro: un triángulo de luz que gira. */
export const VERT_HAZ = `#version 300 es
precision highp float;
uniform mat4 uVP;
uniform vec3 uOrigen;
uniform vec3 uDir;
uniform float uLargo;
uniform float uAbre;
out vec2 vU;
void main(){
  float u=float(gl_VertexID/2);
  float s=float(gl_VertexID%2)*2.-1.;
  vec3 p=uOrigen+uDir*u*uLargo+vec3(0.,s*(.25+u*uLargo*uAbre),0.);
  vU=vec2(u,s);
  gl_Position=uVP*vec4(p,1.);
}`;

export const FRAG_HAZ = `#version 300 es
precision highp float;
in vec2 vU;
uniform vec4 uLente;
uniform float uFuerza;
out vec4 o;
void main(){
  if(uLente.w>.5 && distance(gl_FragCoord.xy,uLente.xy)>uLente.z) discard;
  float a=pow(1.-abs(vU.y),1.6)*pow(1.-vU.x,1.7)*uFuerza;
  o=vec4(vec3(1.,.84,.56)*a,0.);
}`;
