// The Blender pigments and the brush atlas use display RGB. Keep the same
// convention through the reflection pass and the final ink wash.
import {DoubleSide, ShaderMaterial, BackSide} from 'three';
import {striations} from '../riverInk.js';

const palette = /* glsl */`
  uniform float hour, time, closeUp;
  uniform sampler2D paper;
  varying vec3 point;
  vec3 tint(vec3 dawn,vec3 sunset,vec3 moon) {
    return mix(mix(dawn,sunset,min(hour,1.)),moon,max(0.,hour-1.));
  }
  vec3 mist() {return tint(vec3(.89,.91,.815),vec3(.99,.777,.62),vec3(.26,.414,.528));}
  vec3 glow() {return tint(vec3(1.,.80,.46),vec3(1.,.55,.24),vec3(.72,.91,1.));}
  float wash(vec2 p) {return texture2D(paper,p).a;}
  float grain() {return fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*4375.54)-.5;}
`;
const positionOnly = /* glsl */`
  varying vec3 point;
  void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    point=world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;

export function mountainInk(uniforms) {
  const ground = new ShaderMaterial({
    uniforms,side:DoubleSide,
    vertexShader:/* glsl */`
      attribute vec3 pigment;
      attribute vec3 sprig,stoneTint;
      varying float rockType;
      uniform float time;
      varying vec3 point,shade,face,leaf;
      void main(){
        mat4 frame = modelMatrix;
        #ifdef USE_INSTANCING
          frame *= instanceMatrix;
        #endif
        vec4 v = frame*vec4(position,1.);
        v.x+=sprig.z*.024*sin(time*1.55+v.x*.48+v.z);
        leaf=sprig;rockType=step(.01,stoneTint.r);
        point=v.xyz;
        face=normalize(mat3(frame)*normal);
        shade=pigment;
        gl_Position=projectionMatrix*viewMatrix*v;
      }
    `,
    fragmentShader:palette+`
#define scroll paper
#define reflection 1.
`+striations+/* glsl */`
      uniform sampler2D leaves,lightDepth;
      uniform mat4 sunMatrix;
      uniform float texel,riding;
      uniform vec3 rider;
      varying float rockType;
      float shadow(vec3 p, float slope){
        vec3 projected=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
        if(any(lessThan(projected.xy,vec2(.001)))||any(greaterThan(projected.xy,vec2(.999))))return 1.;
        float d=projected.z-texel*(.86+1.2*slope);
        float value=0.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          value+=step(d,texture2D(lightDepth,projected.xy+vec2(float(i),float(j))*texel*1.15).r);
        }
        return value/9.;
      }
      varying vec3 shade,face,leaf;
      void main(){
        if(cameraPosition.y<0.&&point.y<0.)discard;
        // Cut away intervening roofs or ridges in the chase camera only.
        // The character must remain visible from every heading.
        if(riding>.5){
          vec3 ray=rider+vec3(0.,1.,0.)-cameraPosition;
          vec3 rel=point-cameraPosition;
          float t=dot(rel,ray)/dot(ray,ray);
          if(t<1.12){
            float r=length(rel-ray*t);
            float edge=smoothstep(1.6,3.6,r)*smoothstep(1.6,4.1,length(rel));
            if(grain()+.5>max(edge,smoothstep(.94,1.12,t)))discard;
          }
        }
        vec3 c=shade;
        if(leaf.z>.1) {
          vec4 detail=texture2D(leaves,leaf.xy);
          if(detail.a<.34) discard;
          c*=detail.rgb;
        }
        vec3 eye=point-cameraPosition;
        float dist=length(eye);
        vec3 n=normalize(face);
        if(dot(n,eye)>0.) n=-n;
        float sun=max(0.,dot(n,normalize(vec3(-.56,.82,-.22))));
        float sky=clamp(n.y*.5+.5,0.,1.);
        float rim=pow(1.-abs(dot(n,normalize(eye))),3.);
        vec2 cliff=vec2(point.x+.57*point.z,point.y-.26*point.x);
        vec4 mark=texture2D(paper,cliff*vec2(.117,.046));
        float stripe=texture2D(paper,cliff*vec2(.5,.079)+mark.r*.032).a;
        float rock=(1.-abs(n.y)) * (1.-leaf.z);
        float light=.72+.213*sky+.169*sun+.07*rim;
        float lit=shadow(point,1.-sun);
        if(rockType>.5){
          c=cliffInk(c,point,n,dist);
          c=mix(c,vec3(.137,.266,.257),.14);
        }
        light*=.71+.29*lit;
        light+=.096*(mark.r-.5)+rock*(stripe*.37-.2)+grain()*.031;
        vec3 base=c*light*tint(vec3(1.02,1.03,1.),vec3(1.08,.89,.8),vec3(.34,.51,.69));
        base+=glow()*(sun*.057+rim*.045)*(1.-max(0.,hour-1.)*.6);
        // Gold tile ends, red lanterns and lit windows keep their warmth at night.
        float gold=smoothstep(.64,.95,c.r)*smoothstep(.18,.42,c.r-c.b);
        base+=gold*vec3(.21,.12,.026)*hour*(1.-leaf.z);
        if(leaf.z<.05&&rockType<.5&&c.r>.70&&c.g>.48&&c.b<.53)
          base+=vec3(.24,.124,.045)*max(0.,hour-1.);
        float farFog=mix(smoothstep(104.,170.,dist),smoothstep(13.5,51.,dist),closeUp);
        float veil=texture2D(paper,point.xz*.017+vec2(.01*time,0.)).a;
        float bank=1.-smoothstep(.0,1.7+veil*2.1,point.y);
        farFog=clamp(farFog*.92+bank*(.04+veil*.22),0.,.965);
        gl_FragColor=vec4(mix(base,mist(),farFog),1.);
      }
    `,
  });
  ground.defaultAttributeValues = {sprig:[0,0,0],stoneTint:[0,0,0]};
  const sky = new ShaderMaterial({
    uniforms,side:BackSide,depthWrite:false,
    vertexShader:positionOnly,
    fragmentShader:palette+/* glsl */`
      void main(){
        vec3 dir=normalize(point-cameraPosition);
        float az=atan(dir.x,-dir.z);
        float y=dir.y;
        vec3 haze=mist();
        vec3 zenith=tint(vec3(.36,.656,.74),vec3(.47,.37,.545),vec3(.033,.069,.176));
        vec3 color=mix(haze,zenith,smoothstep(-.09,.48,y));
        float disk=length(dir-normalize(vec3(-.32,.155,-1.)));
        color+=glow()*(.13*exp(-6.*disk)+.56*(1.-smoothstep(.047,.050,disk)));
        vec2 clouds=vec2(az*.37+time*.001,y*1.9);
        color+=vec3(.17)*smoothstep(.44,.76,wash(clouds))*(1.-max(0.,hour-1.)*.78);
        for(int i=0;i<3;i++){
          float layer=float(i);
          float a=az*.65+layer*.312;
          float h=max(-.072,.15-.058*layer+.31*(wash(vec2(a,.2*layer))-.5)+.084*(wash(vec2(a*3.4,.06))-.5));
          float edge=1.-smoothstep(h-.026,h+.016,y);
          vec3 ridge=mix(haze,vec3(.042,.16,.22),.23+.18*layer);
          color=mix(color,mix(haze,ridge,smoothstep(-.082,h,y)),edge*.63);
        }
        gl_FragColor=vec4(color+grain()*.027,1.);
      }
    `,
  });
  const water = new ShaderMaterial({
    uniforms,vertexShader:positionOnly,
    fragmentShader:palette+/* glsl */`
      uniform sampler2D mirror;
      uniform mat4 reflected;
      uniform float hasMirror,riding;
      uniform vec3 rider;
      void main(){
        vec3 eye=point-cameraPosition;
        vec2 p=point.xz;
        vec2 uv=p*vec2(.071,.164);
        float a=wash(uv+time*.008);
        float b=wash(uv*vec2(1.6,4.)+vec2(a*.23,time*.041));
        float band=smoothstep(.69,.85,b)*smoothstep(.35,.69,a);
        vec3 sea=tint(vec3(.20,.575,.565),vec3(.387,.491,.51),vec3(.075,.244,.333));
        sea+=.136*(a-.45)+.078*(b-.42);
        if(riding>.5){
          // The sword casts an ink wash on the water with a pair of ripples.
          vec2 rel=point.xz-rider.xz;
          float dist=length(rel);
          float nearWater=1.-smoothstep(1.3,5.,rider.y);
          float ripple=fract(dist*.88-time*.42+.04*b);
          sea*=1.-.23*exp(-dist*dist*1.45)*nearWater;
          sea+=vec3(.47,.85,.8)*(.28+.18*a)*nearWater*(1.-smoothstep(.34,2.,dist))*
               smoothstep(.1,.5,dist)*(1.-smoothstep(.0,.044,abs(ripple-.5)));
        }
        vec4 q=reflected*vec4(point,1.);
        vec2 pos=q.xy/q.w*.5+.5;
        vec3 col=texture2D(mirror,pos+vec2(.012*(b-.5),.025*(a-.5)+.031*(b-.5))).rgb;
        sea=mix(sea,col,hasMirror*(.39+.13*closeUp));
        sea+=glow()*(.12+.13*a)*band;
        sea+=glow()*pow(max(0.,dot(normalize(eye.xz),normalize(vec2(-.32,-1.)))),64.)*(.063+band*.45);
        float fog=mix(smoothstep(104.,152.,length(eye)),smoothstep(17.,49.,length(eye)),closeUp);
        fog+=.28*smoothstep(.33,.75,wash(p*.031+time*.006));
        gl_FragColor=vec4(mix(sea,mist(),min(fog,1.))+grain()*.026,1.);
      }
    `,
  });
  const steam = new ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:/* glsl */`
      uniform float time;
      varying vec3 point;
      varying vec2 cloud;
      varying float altitude;
      void main(){
        point=instanceMatrix[3].xyz;
        cloud=position.xy;
        point.x+=sin(time*.121+point.z)*1.4;
        vec4 v=viewMatrix*vec4(point,1.);
        v.xy+=cloud*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        altitude=point.y+cloud.y*instanceMatrix[1].y*viewMatrix[1].y;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:palette+/* glsl */`
      varying vec2 cloud;
      varying float altitude;
      void main(){
        vec2 p=cloud*vec2(.48,.19)+point.xz*.069;
        float ink=texture2D(paper,p+vec2(time*.008,0.)).a;
        float d=dot(cloud,cloud);
        float fade=smoothstep(6.,15.,distance(cameraPosition,point))*smoothstep(.015,1.16,altitude);
        gl_FragColor=vec4(mist()*1.09,fade*(1.-smoothstep(.04,.99,d))*(.14+.72*ink));
      }`,
  });
  return {ground, sky, water, steam};
}
