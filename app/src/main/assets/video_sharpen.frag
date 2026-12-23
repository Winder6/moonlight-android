#version 310 es

// Fixed-strength luma unsharp mask with a configurable sampling radius.
// Strength and radius are supplied by the user setting; no automatic
// edge detection or thresholding is performed here.
precision highp float;

in vec2 v_texCoord;

uniform sampler2D sTexture;
uniform vec2 uTexelSize;        // (1 / streamWidth, 1 / streamHeight)
uniform float uSharpenStrength; // user-selected strength
uniform float uSharpenRadius;   // sampling radius in stream texels
uniform int uSharpenMode;       // 0 = 4-neighbor cross, 1 = 8-neighbor ring

out vec4 fragColor;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

void main()
{
    vec2 stepUv = uTexelSize * uSharpenRadius;
    vec4 center = texture(sTexture, v_texCoord);
    float c = dot(center.rgb, LUMA);

    vec3 h0 = texture(sTexture, v_texCoord + vec2(-stepUv.x,  0.0)).rgb;
    vec3 h1 = texture(sTexture, v_texCoord + vec2( stepUv.x,  0.0)).rgb;
    vec3 v0 = texture(sTexture, v_texCoord + vec2( 0.0, -stepUv.y)).rgb;
    vec3 v1 = texture(sTexture, v_texCoord + vec2( 0.0,  stepUv.y)).rgb;

    float lh0 = dot(h0, LUMA), lh1 = dot(h1, LUMA);
    float lv0 = dot(v0, LUMA), lv1 = dot(v1, LUMA);

    float blur;
    float minL = min(c, min(min(lh0, lh1), min(lv0, lv1)));
    float maxL = max(c, max(max(lh0, lh1), max(lv0, lv1)));

    if (uSharpenMode == 1) {
        // 8-neighbor ring: wider blurred base for stronger, finer detail recovery
        vec3 d0 = texture(sTexture, v_texCoord + vec2(-stepUv.x, -stepUv.y)).rgb;
        vec3 d1 = texture(sTexture, v_texCoord + vec2( stepUv.x, -stepUv.y)).rgb;
        vec3 d2 = texture(sTexture, v_texCoord + vec2(-stepUv.x,  stepUv.y)).rgb;
        vec3 d3 = texture(sTexture, v_texCoord + vec2( stepUv.x,  stepUv.y)).rgb;

        float ld0 = dot(d0, LUMA), ld1 = dot(d1, LUMA);
        float ld2 = dot(d2, LUMA), ld3 = dot(d3, LUMA);

        minL = min(minL, min(min(ld0, ld1), min(ld2, ld3)));
        maxL = max(maxL, max(max(ld0, ld1), max(ld2, ld3)));

        blur = ((lh0 + lh1 + lv0 + lv1) * 2.0 + ld0 + ld1 + ld2 + ld3) / 12.0;
    } else {
        // 4-neighbor cross
        blur = (lh0 + lh1 + lv0 + lv1) * 0.25;
    }

    // Luma-only unsharp mask: avoids chroma fringing on 4:2:0 video
    float delta = (c - blur) * uSharpenStrength;

    // Soft anti-ringing clamp: allow a little overshoot to keep crisp edges
    float overshoot = (maxL - minL) * 0.35;
    float sharpenedL = clamp(c + delta, minL - overshoot, maxL + overshoot);

    // Apply the luma boost equally to RGB so chroma stays unchanged
    fragColor = vec4(clamp(center.rgb + vec3(sharpenedL - c), 0.0, 1.0), center.a);
}
