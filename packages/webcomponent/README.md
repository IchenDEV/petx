# @petx/webcomponent

Framework-free Web Component renderer for animated Codex pet spritesheets.

```bash
npm i @petx/webcomponent
```

```ts
import { definePetXElement } from '@petx/webcomponent';

definePetXElement();
```

```html
<pet-x src="/pets/frieren/spritesheet.webp" animation="idle" size="192"></pet-x>
```

Use attributes like `animation`, `frame`, `playing`, `frame-interval`, `offset-x`, and `offset-y` to tune playback and alignment. For V2 direct assets, set `sprite-version-number="2"` and use either degree input (`look-direction="90"`) or a screen-space vector (`look-direction='{"x":1,"y":0}'`). V1 remains the default when the version is omitted.
