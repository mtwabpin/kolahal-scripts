# Molecules

Twelve well-known molecules as models to turn with a finger: water, carbon dioxide, methane, ammonia, ethanol, benzene,
caffeine, aspirin, glucose, vitamin C, buckminsterfullerene and a piece of DNA.

- `gui molecules` opens the list, and `gui molecules caffeine` one molecule. The model needs Android 11.
- `molecules` lists them in the log, and `molecules caffeine` shows one: its formula and a fact.

On its page:

- a drag turns the model, and a tap on an atom names it;
- a double tap on an atom shows it from closer, and it then turns around that atom. Another double tap shows the whole molecule again;
- two fingers zoom it, up to 10 times in the DNA, and move it. This needs Kolahal 1.28.0;
- a drag on the words scrolls, or goes to the next molecule.

## Where the shapes come from

| Molecule | Its shape |
| --- | --- |
| Water | Worked out: bonds of 0.957 Å at 104.5° |
| Carbon dioxide | Worked out: a straight line, bonds of 1.16 Å |
| Methane | Worked out: a tetrahedron, bonds of 1.087 Å |
| Ammonia | Worked out: bonds of 1.012 Å at 106.7° |
| Benzene | Worked out: a flat ring, C–C 1.397 Å, C–H 1.084 Å |
| Buckminsterfullerene | Worked out: an icosahedron with its corners cut off, bonds of 1.458 Å in the pentagons and 1.401 Å between them |
| Ethanol | [PubChem](https://pubchem.ncbi.nlm.nih.gov/compound/702), CID 702 |
| Caffeine | [PubChem](https://pubchem.ncbi.nlm.nih.gov/compound/2519), CID 2519 |
| Aspirin | [PubChem](https://pubchem.ncbi.nlm.nih.gov/compound/2244), CID 2244 |
| Glucose | [PubChem](https://pubchem.ncbi.nlm.nih.gov/compound/64689), CID 64689, its beta form as a ring |
| Vitamin C | [PubChem](https://pubchem.ncbi.nlm.nih.gov/compound/54670067), CID 54670067 |
| DNA | Measured in a crystal: [Protein Data Bank entry 1BNA](https://www.rcsb.org/structure/1BNA), 12 pairs of bases |

- The worked out ones use standard measured bond lengths and angles, in `web/shapes.js`.
- PubChem's are its computed 3D coordinates (the first conformer), not measurements. A molecule that can bend, such as
  aspirin, takes other shapes too.
- The crystal of the DNA doesn't show hydrogen, so its hydrogen atoms are left out. The small beads between the bases are
  the hydrogen bonds.

The distances between the atoms are true to scale. The atoms are drawn smaller than they are, so the bonds between them can
be seen, and all but hydrogen in one size.
