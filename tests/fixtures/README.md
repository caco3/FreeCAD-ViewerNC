# Test fixtures

All invented; none comes from a real project.

- `demo.FCStd`: written by `tools/make-demo-fcstd.py` (needs `cadquery-ocp`, see the script): an App::Part "Demo assembly" with a
  PartDesign body "Plate" (box with a hole; its features Sketch and Pad hidden), an orange 30 % transparent cylinder "Pin" and a
  hidden box "Hidden cube". Has a thumbnail.
- `nothumb.FCStd`: the same without `thumbnails/Thumbnail.png` (like a file saved by FreeCAD's command line).
- `broken.FCStd`: not a zip file.
