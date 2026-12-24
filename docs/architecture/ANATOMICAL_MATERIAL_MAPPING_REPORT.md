# Anatomical Material Mapping Report

| System / Organ | Palette Hex (`anatomyPalette.ts`) | Material Finish (`OpenAnatomyFemaleBody.tsx`) |
| --- | --- | --- |
| External Skin | `#DFB497` | `MeshPhysicalMaterial`, `roughness: 0.56`, `sheen: 0.42`, `opacity <= 0.16` (Internal) / `1.0` (External) |
| Skeleton | `#DDD4C1` (teeth `#F5F2EA`) | `MeshStandardMaterial` + procedural bone normal/roughness maps |
| Muscles | `#A83E3A` family + tendon enhancement | `MeshPhysicalMaterial`, `clearcoat: 0.16`, `sheen: 0.25` |
| Heart | `#A83E42` | `MeshPhysicalMaterial`, `roughness: 0.32`, `clearcoat: 0.42`, `sheen: 0.22` |
| Lungs | `#E9A3A8` | Same glossy organ PBR |
| Liver | `#864536` | Same glossy organ PBR |
| Stomach / Small Intestine / Colon | `#D58D91` / `#E7A19D` / `#C9827E` | Same glossy organ PBR (warm pink/terracotta, zero purple/blue) |
| Kidneys / Pancreas / Spleen | `#984D47` / `#C5A06C` / `#78445A` | Same glossy organ PBR |
| Urinary Bladder | `#D7A0A0` | Same glossy organ PBR |
| Uterus / Vagina / Fallopian Tubes / Ovaries | `#C86D7A` / `#E3B898` | Same glossy organ PBR |
| Arteries / Veins / Pulmonary | `#B8292F` / `#2D58A8` / `#8B3A62` | `MeshPhysicalMaterial`, `clearcoat: 0.35` |
| Nervous System | `#D8B24C` | `MeshStandardMaterial`, `roughness: 0.44` |
| Diaphragm | `#B85D58` | `opacity: 0.16` (Internal) / `0.72` (Muscles), `depthWrite: false` |
