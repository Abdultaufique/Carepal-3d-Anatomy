# Male vs Female Geometry Comparison (Same-Condition Reference: Age 30, 170 cm, 70 kg)

| System | Male (`male-adult`) | Female (`female-adult`) | Distinct Geometry? |
| --- | --- | --- | --- |
| **External Skin** | `/models/skin.glb` (`shell_src.001`, 18,228 verts, 36,412 tris, height `1.688 m`) | `/models/female/anatomy-female.glb` (`skin`, 32,109 verts, 64,214 tris, female chest/torso/hips) | **Yes** (separate GLB & mesh) |
| **Skeleton & Pelvis** | `/models/skeleton.glb` (Z-Anatomy, 241 meshes, height `1.696 m`) | `/models/female/bonehub-skeleton.glb` (BoneHub CT `02_Female`, 135 meshes, 1,955,540 tris, height `1.717 m`) | **Yes** (separate CT-derived female skeleton) |
| **Muscular System** | `/models/muscles.glb` (Z-Anatomy, 439 meshes) | `/models/female/anatomy-female.glb` (`muscles` group, Open Anatomy 3D) | **Different source from Male Z-Anatomy, but shares Open Anatomy base with `anatomy-male-ref.glb`** (`status: 'partial'`) |
| **Reproductive / Mammary** | `/models/repro_male.glb` (10 meshes: prostate, testes, epididymis, penis, seminal glands) | `/models/female/anatomy-female.glb` (`uterus`, `ovary_l`, `ovary_r`, `fallopian_tubes`, `vagina`, `breast_l`, `breast_r`) | **Yes** |
| **Organs / Vessels / Nervous** | `/models/organs.glb`, `/models/vessels.glb`, `/models/nervous.glb` | `/models/female/anatomy-female.glb` (`organs`, `vessels`, `nerves`) | **Yes** (separate GLB bundles) |
| **Ear / Cochlea** | `/models/ear.glb` | Not separated (`status: 'missing'`) | Male only |
