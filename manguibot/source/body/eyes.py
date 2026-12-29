def big_eyes():
    t=bpy.data.materials["Mat_Mascot_Visor_Lids"].node_tree; n=0
    for d in t.animation_data.drivers:
        x=d.driver.expression; o=x
        for s in "LR":
            if f'"{s}_h"' in d.data_path: x=x.replace("+0.017*c","+0.057*c")
            if f'"{s}_w"' in d.data_path: x=x.replace("+0.066*c","+0.086*c")
            if f'"{s}_ring"' in d.data_path: x=x.replace("-0.195*c","-0.19*c")
            if f'"{s}_tH"' in d.data_path and "*c" not in x: x=x.replace("+(","+(+0.2*c",1)
            if f'"{s}_bH"' in d.data_path and "*c" not in x: x=x.replace("+(","+(-0.2*c",1)
        if x!=o: assert len(x)<256; d.driver.expression=x; n+=1
    print("EYES drivers changed",n)
