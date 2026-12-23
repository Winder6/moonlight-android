#version 310 es

// Fixed-strength unsharp mask sharpening.
// Strength is supplied by the user setting (uSharpenStrength);
// no automatic edge detection or thresholding is performed here.
precision highp float;

in vec2 v_texCoord;

uniform sampler2D sTexture;
uniform vec2 uTexelSize;
uniform float uSharpenStrength;
uniform int uSharpenMode; // 0 = 4-neighbor, 1 = 8-neighbor (Moonlight XR Quality tier)

out vec4 fragColor;

void main()
{
    vec4 center = texture(sTexture, v_texCoord);

    vec3 blur;
    if (uSharpenMode == 1) {
        // 8-neighbor average for a finer blurred base (Moonlight XR Quality)
        blur = (
            texture(sTexture, v_texCoord + vec2(-uTexelSize.x, -uTexelSize.y)).rgb +
            texture(sTexture, v_texCoord + vec2( 0.0,            -uTexelSize.y)).rgb +
            texture(sTexture, v_texCoord + vec2( uTexelSize.x, -uTexelSize.y)).rgb +
            texture(sTexture, v_texCoord + vec2(-uTexelSize.x,  0.0)).rgb +
            texture(sTexture, v_texCoord + vec2( uTexelSize.x,  0.0)).rgb +
            texture(sTexture, v_texCoord + vec2(-uTexelSize.x,  uTexelSize.y)).rgb +
            texture(sTexture, v_texCoord + vec2( 0.0,            uTexelSize.y)).rgb +
            texture(sTexture, v_texCoord + vec2( uTexelSize.x,  uTexelSize.y)).rgb
        ) * 0.125;
    } else {
        // 4-neighbor average as the blurred base
        blur = (
            texture(sTexture, v_texCoord + vec2(-uTexelSize.x, 0.0)).rgb +
            texture(sTexture, v_texCoord + vec2( uTexelSize.x, 0.0)).rgb +
            texture(sTexture, v_texCoord + vec2(0.0, -uTexelSize.y)).rgb +
            texture(sTexture, v_texCoord + vec2(0.0,  uTexelSize.y)).rgb
        ) * 0.25;
    }

    // Unsharp mask: center + strength * high-frequency detail
    vec3 sharpened = center.rgb + (center.rgb - blur) * uSharpenStrength;
    fragColor = vec4(clamp(sharpened, 0.0, 1.0), center.a);
}
