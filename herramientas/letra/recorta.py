import sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
o, d = sys.argv[1:3]
f = TTFont(o); print("ejes", [(a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in f["fvar"].axes], "glifos", len(f.getGlyphOrder()))
f = instancer.instantiateVariableFont(f, {"wght": (500, 900), "wdth": (100, 125)})
op = subset.Options(); op.flavor = "woff2"; op.layout_features = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk", "tnum", "case"]; op.name_IDs = [1, 2, 3, 4, 6, 13, 14, 16, 17, 25]
s = subset.Subsetter(op); s.populate(unicodes=list(range(0x20, 0x7F)) + list(range(0xA0, 0x100)) + [0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x20AC, 0x2122, 0x2192, 0x2212, 0x00D7]); s.subset(f)
f.flavor = "woff2"; f.save(d); print("ejes", [(a.axisTag, a.minValue, a.maxValue) for a in f["fvar"].axes])
