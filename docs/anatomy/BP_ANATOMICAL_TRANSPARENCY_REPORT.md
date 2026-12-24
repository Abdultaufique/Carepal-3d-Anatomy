# Blood Pressure Anatomical Transparency Report

| Focus Role | Opacity | `depthWrite` | Visible | Structures |
| --- | ---: | --- | --- | --- |
| `TARGET_ORGAN` | `1.00` | `true` | Yes | Heart ventricles/atria, aorta (`ascending`/`arch`/`descending`/`abdominal`), coronary arteries, major thoracic arteries |
| `SECONDARY_CONTEXT` | `0.25` | `false` | Yes | Right & left lungs, trachea, bronchi, pulmonary vessels, vena cava, thoracic veins |
| `TRANSLUCENT_SKELETON` | `0.08` | `false` | Yes | Rib cage, sternum, clavicles, scapulae, spine |
| `GHOSTED_EXTERNAL_SKIN` | `0.05` | `false` | Yes | External body skin shell |
| `HIDDEN_NON_TARGET` | `0.00` | `false` | No | Liver, stomach, pancreas, spleen, kidneys, intestines, bladder, reproductive structures, muscles, nerves, ear |
| `DEFAULT_FULL_BODY` | `1.00` | `true` | Yes | Full restoration on `Full Body` reset or non-BP vital selection |
