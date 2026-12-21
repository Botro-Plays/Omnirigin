"""Prepare the original PT-on-WoC Tripo export for Hearthbank.

Usage: py prepare-traveler.py path/to/the/original/tripo_export.glb
"""
import json
from pathlib import Path
import struct
import sys

import numpy as np


MODEL_SCALE = 1.76
WALK_START = 9 / 24
WALK_END = 36 / 24
WIDTHS = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}


def read_glb(path):
    data = path.read_bytes()
    magic, version, size, json_size, kind = struct.unpack_from("<4sIII4s", data)
    if (magic, version, size, kind) != (b"glTF", 2, len(data), b"JSON"):
        raise ValueError("Expected a glTF 2.0 binary asset")
    bin_size, bin_kind = struct.unpack_from("<I4s", data, 20 + json_size)
    if bin_kind != b"BIN\0":
        raise ValueError("Expected an embedded asset buffer")
    return json.loads(data[20:20 + json_size]), data[28 + json_size:28 + json_size + bin_size]


def interpolate(values, times, sample_times, rotation):
    right = np.searchsorted(times, sample_times, side="right").clip(1, len(times)-1)
    left = right - 1
    progress = np.clip((sample_times-times[left])/(times[right]-times[left]), 0, 1)[:, None]
    first, last = values[left], values[right]
    if rotation:
        last = np.where(np.sum(first*last, axis=1, keepdims=True)<0, -last, last)
    samples = first+(last-first)*progress
    if rotation:
        samples /= np.linalg.norm(samples, axis=1, keepdims=True)
    return samples


def prepare(source, destination):
    original, binary = read_glb(source)
    original_views = original.pop("bufferViews")
    original_accessors = original.pop("accessors")
    source_clips = original.pop("animations")
    output = original
    output.update(accessors=[], bufferViews=[], animations=[])
    payload = bytearray()
    views, accessors = {}, {}

    def add_view(data, entry=None):
        payload.extend(b"\0"*(-len(payload)%4))
        view = {**(entry or {}), "buffer": 0, "byteOffset": len(payload), "byteLength": len(data)}
        output["bufferViews"].append(view)
        payload.extend(data)
        return len(output["bufferViews"])-1

    def retain_view(index):
        if index not in views:
            view = original_views[index]
            start = view.get("byteOffset",0)
            views[index] = add_view(binary[start:start+view["byteLength"]],view)
        return views[index]

    def retain_accessor(index):
        if index not in accessors:
            a = original_accessors[index]
            output["accessors"].append({**a, "bufferView": retain_view(a["bufferView"])})
            accessors[index] = len(output["accessors"])-1
        return accessors[index]

    def get_values(index):
        a = original_accessors[index]
        view = original_views[a["bufferView"]]
        width = WIDTHS[a["type"]]
        offset = view.get("byteOffset",0)+a.get("byteOffset",0)
        return np.frombuffer(binary,"<f4",a["count"]*width,offset).reshape(-1,width)

    def add_samples(values, kind):
        values = np.asarray(values,dtype="<f4")
        entry = {"bufferView":add_view(values.tobytes()),"componentType":5126,
                 "count":len(values),"type":kind}
        if kind=="SCALAR":
            entry.update(min=values.min(axis=0).tolist(),max=values.max(axis=0).tolist())
        output["accessors"].append(entry)
        return len(output["accessors"])-1

    for image in output["images"]:
        image["bufferView"] = retain_view(image["bufferView"])
    for mesh in output["meshes"]:
        for primitive in mesh["primitives"]:
            for key,index in primitive["attributes"].items():
                primitive["attributes"][key] = retain_accessor(index)
            if "indices" in primitive:
                primitive["indices"] = retain_accessor(primitive["indices"])
    for skin in output["skins"]:
        skin["inverseBindMatrices"] = retain_accessor(skin["inverseBindMatrices"])

    idle = next(a for a in source_clips if a["name"].startswith("A calm standing idle"))
    walk = next(a for a in source_clips if a["name"]=="walk")
    idle_end = max(float(get_values(s["input"])[-1,0]) for s in idle["samplers"])
    for name,clip,start,end in (("Idle",idle,0,idle_end),("Walk",walk,WALK_START,WALK_END)):
        duration = end-start
        sample_times = np.linspace(start,end,round(duration*24)+1)
        samples_ratio = (sample_times-start)/duration
        input_accessor = add_samples((sample_times-start)[:, None],"SCALAR")
        channels, samplers = [], []
        for channel in clip["channels"]:
            target = channel["target"]
            path = target["path"]
            sampler = clip["samplers"][channel["sampler"]]
            times = get_values(sampler["input"])[:,0]
            data = get_values(sampler["output"])
            values = interpolate(data,times,sample_times,path=="rotation")
            node = output["nodes"][target["node"]]
            if name=="Walk" and node["name"]=="pelvis" and path=="translation":
                # This rig's pelvis translates along local X for forward motion.
                stride = float(values[-1,0]-values[0,0])*MODEL_SCALE
                values[:,:2] -= values[0,:2]+samples_ratio[:,None]*(values[-1,:2]-values[0,:2])
                output["asset"].setdefault("extras",{})["walkCycleMeters"] = stride
            closing = (np.clip((sample_times-(end-.18))/.18,0,1)**2)[:,None]
            first = values[0].copy()
            if path=="rotation":
                signs = np.where((values@first)<0,-1,1)[:,None]
                values = values*(1-closing)+first*signs*closing
                values /= np.linalg.norm(values,axis=1,keepdims=True)
            else:
                values = values*(1-closing)+first*closing
            channels.append({"target":target,"sampler":len(samplers)})
            samplers.append({"input":input_accessor,"interpolation":"LINEAR",
                             "output":add_samples(values,"VEC4" if path=="rotation" else "VEC3")})
            if name=="Idle":
                node[path] = first.tolist()
        output["animations"].append({"name":name,"channels":channels,"samplers":samplers})

    armature = next(node for node in output["nodes"] if node["name"]=="Armature")
    armature.update(scale=[MODEL_SCALE]*3,translation=[0,.017,0])
    output["asset"]["generator"] = "Tripo source, prepared for Omnirigin"
    output["asset"]["extras"]["sourceAsset"] = source.name
    payload.extend(b"\0"*(-len(payload)%4))
    output["buffers"] = [{"byteLength":len(payload)}]
    document = json.dumps(output,separators=(",",":")).encode()
    document += b" "*(-len(document)%4)
    destination.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(document)+len(payload))+
                            struct.pack("<I4s",len(document),b"JSON")+document+
                            struct.pack("<I4s",len(payload),b"BIN\0")+payload)


if __name__=="__main__":
    path = Path(__file__).with_name("traveler.glb")
    prepare(Path(sys.argv[1]),path)
    print(f"{path.name}: {path.stat().st_size:,} bytes")
