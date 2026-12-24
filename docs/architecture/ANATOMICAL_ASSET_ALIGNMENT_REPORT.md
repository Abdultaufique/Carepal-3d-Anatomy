# Anatomical Asset Alignment Report

- **Male Reference (`male-adult`):** Z-Anatomy CC BY-SA 4.0 (`public/models/*.glb`) — **unmodified**.
- **Female Integrated Reference (`female-adult`):** Open Anatomy 3D CC BY 4.0 (`public/models/female/anatomy-female.glb`, `1.620 m` single shared root) — aligned across skin, 28-node skeleton, muscles, organs, vessels, nerves, and female reproductive structures.
- **Female Standalone CT Skeleton (`Skeleton Only` mode):** BoneHub Visible Human Female CT `02_Female` CC BY 4.0 (`public/models/female/bonehub-skeleton.glb`, `135` bones, `1,955,540` tris, `1.717 m`).
- **Remaining Limitations:** Open Anatomy 3D merges individual lung lobes, rectum, cervix, and duodenum/jejunum/ileum into parent meshes; `breast_l` source translation is `x=-0.038`; no separate female-specific muscle GLB is available; live browser screenshots require a browser with Chrome DevTools enabled (`DevToolsActivePort` is unavailable in this environment).
