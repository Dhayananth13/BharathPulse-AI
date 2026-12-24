import React, { useEffect, useRef } from 'react';

export type OrbMood = 'calm' | 'listening' | 'thinking' | 'acting' | 'speaking' | 'done' | 'error';

/** Base, first glint and second glint per mood, as 0-1 RGB. */
const MOODS: Record<OrbMood, [number[], number[], number[]]> = {
  calm: [[0.13, 0.25, 0.53], [0.98, 0.6, 0.26], [0.42, 0.7, 0.46]],
  listening: [[0.62, 0.27, 0.06], [1.0, 0.72, 0.36], [0.93, 0.48, 0.12]],
  thinking: [[0.12, 0.32, 0.48], [0.55, 0.78, 0.92], [0.24, 0.5, 0.72]],
  acting: [[0.1, 0.32, 0.18], [0.6, 0.86, 0.6], [0.95, 0.62, 0.28]],
  speaking: [[0.24, 0.19, 0.44], [0.78, 0.66, 0.96], [0.96, 0.6, 0.34]],
  done: [[0.13, 0.38, 0.17], [0.62, 0.88, 0.62], [0.4, 0.72, 0.42]],
  error: [[0.45, 0.06, 0.12], [0.94, 0.45, 0.48], [0.78, 0.12, 0.2]],
};

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uT; uniform float uLvl;
uniform vec3 uA; uniform vec3 uB; uniform vec3 uC;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*noise(p);p=p*1.9+3.1;a*=.36;}return s*1.18;}
void main(){
 vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y*1.04;
 float r=length(uv); float px=2.5/uRes.y;
 float mask=1.-smoothstep(1.-px,1.,r);
 if(mask<=0.){gl_FragColor=vec4(0.);return;}
 float z=sqrt(max(0.,1.-r*r)); vec3 n=vec3(uv,z);
 float t=uT*.16;
 float a=t*.7; mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));
 vec3 q=n; q.xz=R*q.xz; q*=1.05;
 vec3 w=vec3(fbm(q+t),fbm(q+4.3-t*.8),fbm(q+9.1));
 float f=fbm(q*.9+w*(2.3+uLvl*1.4));
 float ridge=1.-abs(f*2.-1.);
 vec3 c=mix(uA*.6,uA*1.5+.06,smoothstep(.2,.8,f));
 c=mix(c,uB,smoothstep(.42,.86,w.x+.32*(uv.y-uv.x)*.6)*.95);
 c=mix(c,uC,smoothstep(.42,.86,w.y+.32*(uv.x-uv.y)*.6)*.85);
 c+=pow(ridge,6.)*.16;
 float lit=clamp(dot(n,normalize(vec3(-.45,.65,.7))),0.,1.);
 c*=.72+.5*lit;
 c+=pow(lit,22.)*.28;
 c=mix(c,vec3(.93,.95,.98),pow(1.-z,2.6)*.55);
 c*=1.+uLvl*.18;
 gl_FragColor=vec4(c*mask,mask);
}`;

interface PulseOrbProps {
  mood?: OrbMood;
  /** 0-1, e.g. microphone level; stirs the surface. */
  level?: number;
  className?: string;
}

/** The BharatPulse orb. Falls back to a static CSS sphere without WebGL. */
export const PulseOrb: React.FC<PulseOrbProps> = ({ mood = 'calm', level = 0, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const target = useRef({ mood, level });
  const redraw = useRef<() => void>(() => {});
  target.current = { mood, level };

  useEffect(() => redraw.current(), [mood]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!canvas || !gl) return;

    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(program, name);
    const loc = { res: u('uRes'), t: u('uT'), lvl: u('uLvl'), a: u('uA'), b: u('uB'), c: u('uC') };

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const colors = MOODS[target.current.mood].map((c) => [...c]);
    let lvl = 0;
    let clock = 8;
    let last = performance.now();
    let raf = 0;
    let visible = true;

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      lvl += (target.current.level - lvl) * 0.12;
      clock += dt * (1 + lvl * 2.5);
      const ease = still ? 1 : 0.06;
      MOODS[target.current.mood].forEach((c, i) =>
        c.forEach((v, j) => (colors[i][j] += (v - colors[i][j]) * ease))
      );
      const size = Math.min(640, Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
      if (size > 0 && canvas.width !== size) canvas.width = canvas.height = size;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(loc.res, canvas.width, canvas.height);
      gl.uniform1f(loc.t, clock);
      gl.uniform1f(loc.lvl, lvl);
      gl.uniform3fv(loc.a, colors[0]);
      gl.uniform3fv(loc.b, colors[1]);
      gl.uniform3fv(loc.c, colors[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.opacity = '1';
    };
    const loop = (now: number) => {
      draw(now);
      raf = visible && !still ? requestAnimationFrame(loop) : 0;
    };
    redraw.current = () => {
      if (still) requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(loop);

    // Only spend GPU time while the orb is on screen
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf && !still) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      redraw.current = () => {};
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <span className={`relative block aspect-square ${className}`} aria-hidden="true">
      <span className="bp-orb absolute inset-[3%]" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" style={{ opacity: 0 }} />
    </span>
  );
};
