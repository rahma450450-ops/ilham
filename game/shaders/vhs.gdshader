shader_type canvas_item;
render_mode unshaded;
uniform sampler2D scr : hint_screen_texture, repeat_disable, filter_linear;
uniform float amt = 1.0;      // kekuatan VHS
uniform float glitch = 0.0;   // gangguan sesaat
uniform float red = 0.0;      // kilat darah
uniform float dark = 0.0;     // vinyet tambahan
uniform float sat = 1.0;
uniform float fade = 0.0;     // ke hitam
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void fragment(){
	vec2 uv = SCREEN_UV;
	float t = TIME;
	float line = floor(uv.y*240.0);
	float g = glitch;
	uv.x += (h(vec2(line, floor(t*24.0)))-0.5)*(0.0006*amt + 0.05*g);
	float band = smoothstep(0.0,0.02,fract(uv.y*0.9 - t*0.07)) * smoothstep(0.06,0.02,fract(uv.y*0.9 - t*0.07));
	uv.x += band*0.006*amt*sin(uv.y*400.0+t*60.0);
	float ca = 0.0009*amt + 0.014*g;
	vec3 c;
	c.r = textureLod(scr, uv+vec2(ca,0.0), 0.0).r;
	c.g = textureLod(scr, uv, 0.0).g;
	c.b = textureLod(scr, uv-vec2(ca,0.0), 0.0).b;
	float l = dot(c, vec3(0.299,0.587,0.114));
	c = mix(vec3(l), c, sat*(1.0-0.10*amt));
	// kurva film: hitam sedikit terangkat hijau-biru, terang hangat
	c = c*1.06 + vec3(0.006,0.008,0.012)*amt;
	c *= mix(vec3(1.0), vec3(1.06,1.0,0.93), smoothstep(0.1,0.8,l));
	c *= 1.0 - 0.09*amt*step(0.5, fract(uv.y*360.0));
	c += (h(uv*vec2(640.0,360.0)+fract(t)*91.0)-0.5)*(0.055*amt+0.25*g);
	vec2 d = SCREEN_UV-0.5;
	float v = dot(d,d);
	c *= 1.0 - v*(0.75*amt + dark*1.9);
	c = mix(c, vec3(0.42,0.0,0.0)*(0.35+l*1.4), clamp(red*(0.35+v*2.2),0.0,1.0));
	COLOR = vec4(c*(1.0-fade), 1.0);
}
