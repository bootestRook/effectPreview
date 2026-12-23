// Independent editor-only project. Orthographic XZ render at the battlefield's 100 px/unit.
using System;
using System.IO;
using System.Linq;
using UnityEngine;
using UnityEditor;
using UnityEngine.Rendering;
using UnityEditor.SceneManagement;
using Object = UnityEngine.Object;

public static class Capture {
    const float Step = 1f/30;
    static Camera cam;
    static Texture2D readback;

    public static void Bake() {
        EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        ShaderUtil.allowAsyncCompilation = false;
        cam = new GameObject("Capture").AddComponent<Camera>();
        cam.transform.rotation = Quaternion.Euler(90,0,0);
        cam.clearFlags = CameraClearFlags.SolidColor;
        cam.orthographic = true;
        cam.enabled = false;
        cam.allowHDR = cam.allowMSAA = false;
        Debug.Log("Pipeline "+QualitySettings.renderPipeline+" "+SystemInfo.graphicsDeviceName);
        Render("blade","skill/feijian/eff_pg_feijian_zd", 18, 12, 1.2f, 320, 792, -2.5f);
        Render("castFlash","skill/feijian/eff_feijian_kaihuo", 30, 0, .5f, 420, 420);
        if (Environment.GetCommandLineArgs().Contains("-swordOnly")) {
            Debug.Log("CAPTURE COMPLETE");
            return;
        }
        Render("fire","skill/lihuojue/eff_lihuojue_skill01_fly", 43, 6, 1, 512, 952, -2.5f);
        Render("burst","skill/lihuojue/eff_lihuojue_skill01_hit", 33, 0, .7f, 640, 640);
        Render("ice","skill/xuanbingci/eff_xuanbingci_skill01_fly2", 38, 12, 1, 520, 1344, -4);
        Render("shard","skill/xuanbingci/eff_xuanbingci_skill01_hit2", 34, 0, 1, 512, 512);
        Render("thunder","skill/tianleiyin/eff_tianleiyin_skill01_prepare01", 56, 0, 1, 1080, 1352, 3);
        Render("shock","common/buff/mabi/eff_tongyong_mabi_hit", 30, 0, 1, 320, 320);
        Debug.Log("CAPTURE COMPLETE");
    }
    static Color32[] Pixels(Color bg) {
        cam.backgroundColor = bg;
        cam.Render();
        var before = RenderTexture.active;
        RenderTexture.active = cam.targetTexture;
        readback.ReadPixels(new Rect(0,0,readback.width,readback.height),0,0,false);
        RenderTexture.active=before;
        return readback.GetPixels32();
    }
    static void Render(string key, string path, int count, float speed, float scale, int w,int h,float offset=0) {
        var dst = Path.GetFullPath("../frames/"+key);
        Directory.CreateDirectory(dst);
        var prefab = AssetDatabase.LoadAssetAtPath<GameObject>("Assets/Resources/Effect/"+path+".prefab");
        var go = Object.Instantiate(prefab,Vector3.zero,Quaternion.identity);
        go.transform.localScale *= scale;
        // High LOD enables both object sets (LodBehaviour.OnLodLevelChg).
        if(key=="ice" || key=="thunder") go.transform.Find("L").gameObject.SetActive(true);
        var systems = go.GetComponentsInChildren<ParticleSystem>();
        var animations = go.GetComponentsInChildren<Animation>();
        var trails = go.GetComponentsInChildren<TrailRenderer>();
        var rt = new RenderTexture(w,h,24,RenderTextureFormat.ARGB32);
        rt.Create();
        cam.targetTexture = rt;
        cam.orthographicSize = h/200f;
        cam.aspect = (float)w/h;
        readback = new Texture2D(w,h,TextureFormat.RGBA32,false);
        uint seed=71;
        foreach(var ps in systems) {
            ps.Stop(false,ParticleSystemStopBehavior.StopEmittingAndClear);
            if (ps.useAutoRandomSeed) ps.randomSeed=seed++;
            ps.Simulate(0,false,true,false);
        }
        foreach(var t in trails) t.Clear();
        Debug.Log($"CAPTURE {key} systems={systems.Length} trails={trails.Length} color={QualitySettings.activeColorSpace}");
        for (int frame=0; frame<count; ++frame) {
            float time=(frame+1)*Step;
            go.transform.position = Vector3.forward*(time*speed);
            foreach(var ps in systems) ps.Simulate(Step,false,false,false);
            foreach(var animation in animations)
                animation.clip.SampleAnimation(animation.gameObject, time % animation.clip.length);
            foreach(var trail in trails) {
                // Rebuild only the last trail.time seconds, independent of editor wall time.
                trail.Clear();
                int n=Math.Min(frame+1, Mathf.RoundToInt(trail.time/Step));
                for(int j=n;j>=0;--j)
                    trail.AddPosition(trail.transform.position-Vector3.forward*(j*Step*speed));
            }
            cam.transform.position=go.transform.position+new Vector3(0,25,offset);
            var black=Pixels(Color.black);
            var gray=Pixels(new Color(64/255f,64/255f,64/255f,1));
            var x0=w; var y0=h; var x1=0; var y1=0; int pink=0;
            // Solve output = source + background * transmission. Preserve both blend modes.
            for (int i=0;i<black.Length;i++) {
                Color32 b=black[i],g=gray[i];
                int transmission=Math.Max(g.r-b.r,Math.Max(g.g-b.g,g.b-b.b));
                if (b.r>190 && b.b>190 && b.g<12) pink++;
                byte mask=(byte)Mathf.Clamp(255-4*transmission,0,255);
                if (mask<=3) mask=0;
                black[i].a=mask;
                if (b.r+b.g+b.b+mask <= 3) {black[i]=default; continue;}
                int x=i%w,y=i/w;
                x0=Math.Min(x0,x);x1=Math.Max(x1,x);
                y0=Math.Min(y0,y);y1=Math.Max(y1,y);
            }
            if(frame%6==0)
                Debug.Log($"FRAME {key} {frame} ps={systems.Sum(p=>p.particleCount)} rect={x0},{y0}-{x1},{y1} pink={pink}");
            if(x1<x0){ x0=x1=0; y0=y1=0; }
            using(var file = new BinaryWriter(File.Open(dst+"/"+frame+".bin",FileMode.Create))) {
                file.Write(x0-w/2);
                file.Write(h/2-y1-1-(int)(offset*100));
                file.Write(x1-x0+1); file.Write(y1-y0+1);
                for(int y=y1;y>=y0;y--)
                    for(int x=x0;x<=x1;x++) {
                        var c=black[y*w+x];
                        file.Write(c.r); file.Write(c.g); file.Write(c.b); file.Write(c.a);
                    }
            }
        }
        cam.targetTexture=null;
        rt.Release();
        Object.DestroyImmediate(rt);
        Object.DestroyImmediate(readback);
        Object.DestroyImmediate(go);
    }
}
