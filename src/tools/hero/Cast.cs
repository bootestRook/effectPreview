// Sample Spine transforms and the matching meshes at the same instant.
// The source atlas is premultiplied. Save straight alpha pixels for Canvas 2D.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text.Encodings.Web;
using System.Text.Json;
using Spine;
class Hero : TextureLoader
{
    const int Fps = 30;
    const double Scale = 0.375;
    public void Load(AtlasPage page, string path) { page.rendererObject = path; }
    public void Unload(object texture) { }
    static void Main(string[] args)
    {
        string path = args[0];
        using var reader = new System.IO.StreamReader(path + ".atlas.txt");
        var atlas = new Atlas(reader, System.IO.Path.GetDirectoryName(path), new Hero());
        var data = new SkeletonBinary(atlas).ReadSkeletonData(path + ".skel.bytes");
        Console.WriteLine("{0}x{1} {2} {3} constraints", data.Width, data.Height, data.Version, data.PhysicsConstraints.Count);
        using var texture = new Bitmap(path + ".png");
        if (texture.Width != 512 || texture.Height != 512) throw new Exception("Unexpected atlas");
        var lockTex = texture.LockBits(new Rectangle(0, 0, 512, 512), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        Marshal.Copy(lockTex.Scan0, tex, 0, tex.Length);
        texture.UnlockBits(lockTex);
        var clips = new Dictionary<string, double[][][]>();
        var targetRight = new Dictionary<string, double[][]>();
        bool right = args.Contains("--right");
        Console.WriteLine($"IK {data.IkConstraints.Count}, transform {data.TransformConstraints.Count}, path {data.PathConstraints.Count}");
        foreach (var ik in data.IkConstraints.Where(ik => ik.Target.Name == "DM_ACTOR_WEAPON_TARGET"))
            Console.WriteLine($"IK {ik.Name} target={ik.Target.Name} bones={string.Join(",", ik.Bones.Select(b => b.Name))} mix={ik.Mix}");
        foreach (var constraint in data.TransformConstraints.Where(tc => tc.Target.Name == "DM_ACTOR_WEAPON_TARGET_BASE"))
            Console.WriteLine($"Transform {constraint.Name} bones={string.Join(",", constraint.Bones.Select(b => b.Name))} mixRotate={constraint.MixRotate}");
        var animations = right ? new[] { "idle1", "skill1.3", "skill2.2" } : new[] { "idle1", "skill1", "skill1.3", "skill2.2" };
        foreach (var name in animations)
        {
            var file = name == "idle1" || name == "skill1" ? name + "-native.png" : name + ".png";
            var cols = name == "idle1" ? 8 : name == "skill1" ? 7 : 13;
            var target = right || args.Skip(2).Contains(name) ? Path.Combine(args[1], file) : null;
            clips[name] = Sample(data, name, cols, target, right, out var targets);
            targetRight[name] = targets;
        }
        var document = new {
            model = Path.GetFileName(path), fps = Fps, scale = Scale,
            bones = data.Bones.Select(b => b.Name),
            slots = data.Slots.Select(s => new { name = s.Name, bone = s.BoneData.Index, attachment = s.AttachmentName }),
            clips, targetRight
        };
        var options = new JsonSerializerOptions { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
        File.WriteAllBytes(Path.Combine(args[1], "points.json"), JsonSerializer.SerializeToUtf8Bytes(document, options));
        Console.WriteLine($"Bones {data.Bones.Count}, slots {data.Slots.Count}");
        foreach (var skin in data.Skins)
            foreach (var group in skin.Attachments.GroupBy(item => item.Attachment.GetType().Name))
                Console.WriteLine($"{skin.Name} {group.Key} x{group.Count()}");
    }
    // Spine +Y points up. The first matrix column is the transformed local +X axis.
    static double[] Pose(Bone b) => new[] {
        Math.Round(b.WorldX * Scale, 4),
        Math.Round(-b.WorldY * Scale, 4),
        Math.Round(Math.Atan2(-b.C, b.A), 6)
    };
    static double[][][] Sample(SkeletonData data, string name, int columns, string target, bool useRight, out double[][] targetRight)
    {
        var anim = data.FindAnimation(name);
        int count = (int)Math.Round(anim.Duration * Fps);
        var poses = new double[count][][];
        var original = new Skeleton(data);
        var facingRight = new Skeleton(data);
        var sk = useRight ? facingRight : original;
        var other = useRight ? original : facingRight;
        var aim = facingRight.FindBone("DM_ACTOR_WEAPON_TARGET");
        targetRight = new double[count][];
        var rightHand = facingRight.FindBone("DM_ACTOR_R_WEAPON");
        double weaponShift = 0, vertexShift = 0;
        int left = 0, bottom = 0, right = 0, top = 0;
        var frames = new List<List<Mesh>>();
        for (int i = 0; i < count; i++)
        {
            float t = i / (float)Fps;
            anim.Apply(original, t - 1f / Fps, t, false, null, 1, MixBlend.Replace, MixDirection.In);
            original.UpdateWorldTransform(Skeleton.Physics.Update);
            // ActorIkCmpt sets the weapon target in local Spine units after animation.
            anim.Apply(facingRight, t - 1f / Fps, t, false, null, 1, MixBlend.Replace, MixDirection.In);
            aim.X = 400;
            aim.Y = 86;
            aim.Rotation = 0;
            aim.ScaleX = aim.ScaleY = 1;
            facingRight.UpdateWorldTransform(Skeleton.Physics.Update);
            poses[i] = sk.Bones.Select(Pose).ToArray();
            targetRight[i] = Pose(aim);
            var hand = original.Bones.Items[rightHand.Data.Index];
            weaponShift = Math.Max(weaponShift, Scale * double.Hypot(rightHand.WorldX - hand.WorldX, rightHand.WorldY - hand.WorldY));
            float[] buf = null;
            sk.GetBounds(out float x, out float y, out float w, out float h, ref buf);
            left = Math.Min(left, 4 * (int)Math.Floor(x / 4) - 4);
            bottom = Math.Min(bottom, 4 * (int)Math.Floor(y / 4) - 4);
            right = Math.Max(right, 4 * (int)Math.Ceiling((x + w) / 4) + 4);
            top = Math.Max(top, 4 * (int)Math.Ceiling((y + h) / 4) + 4);
            var frame = new List<Mesh>();
            foreach (var slot in sk.DrawOrder)
            {
                if (slot.Attachment == null || !slot.Bone.Active || slot.A == 0) continue;
                var ma = (MeshAttachment)slot.Attachment;
                if (slot.Data.BlendMode != BlendMode.Normal) throw new Exception("blend type");
                float[] xyz = new float[ma.WorldVerticesLength];
                ma.ComputeWorldVertices(slot, xyz);
                var comparison = new float[xyz.Length];
                ma.ComputeWorldVertices(other.Slots.Items[slot.Data.Index], comparison);
                for (int j = 0; j < xyz.Length; j += 2)
                    vertexShift = Math.Max(vertexShift, Scale * double.Hypot(comparison[j] - xyz[j], comparison[j+1] - xyz[j+1]));
                frame.Add(new Mesh
                {
                    xy = xyz,
                    uv = ma.UVs,
                    tri = ma.Triangles,
                    col = new float[] { slot.B * ma.B * slot.A * ma.A, slot.G * ma.G * slot.A * ma.A, slot.R * ma.R * slot.A * ma.A, slot.A * ma.A }
                });
            }
            frames.Add(frame);
        }
        Console.WriteLine($"{name} right-target maximum displacement in pixels: weapon={weaponShift:F4}, vertex={vertexShift:F4}");
        left = (int)Math.Floor(left / 8.0) * 8;
        top = (int)Math.Ceiling(top / 8.0) * 8;
        right = (int)Math.Ceiling(right / 8.0) * 8;
        bottom = (int)Math.Floor(bottom / 8.0) * 8;
        int W = (right - left) * 3 / 2, H = (top - bottom) * 3 / 2;
        if (count % columns != 0) throw new InvalidDataException($"{name} has {count} frames");
        Console.WriteLine("{0} frame={1}x{2} anchor={3},{4} layout={5}x{6}", name, W / 4, H / 4, -left * 3 / 8, top * 3 / 8, columns, count / columns);
        if (target == null) return poses;
        const int shrink = 4;
        var sw = W / shrink; var sh = H / shrink;
        var sheet = new byte[sw * sh * 4 * count];
        for (int i = 0; i < count; i++)
        {
            var buf = new float[W * H * 4];
            foreach (var mesh in frames[i]) Draw(mesh, buf, W, H, -left * 3 / 2, top * 3 / 2);
            for (int y = 0; y < sh; y++)
            {
                for (int x = 0; x < sw; x++)
                {
                    int p = 4 * (x + sw * (i % columns + (y + i / columns * sh) * columns));
                    int s = shrink * 4 * (x + y * W);
                    float a = 0, red = 0, green = 0, blue = 0;
                    for (int ty = 0; ty < shrink; ty++)
                        for (int tx = 0; tx < shrink; tx++)
                        {
                            int sx = s + 4 * (W * ty + tx);
                            blue += buf[sx]; green += buf[sx + 1]; red += buf[sx + 2]; a += buf[sx + 3];
                        }
                    if (a < 8f) continue;
                    sheet[p + 3] = ToByte(a / 16);
                    sheet[p] = ToByte(255 * blue / a);
                    sheet[p + 1] = ToByte(255 * green / a);
                    sheet[p + 2] = ToByte(255 * red / a);
                }
            }
        }
        Save(target, sw * columns, sh * count / columns, sheet);
        return poses;
    }
    static void Save(string path, int w, int h, byte[] bgra)
    {
        using var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        var locked = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
        Marshal.Copy(bgra, 0, locked.Scan0, bgra.Length);
        bmp.UnlockBits(locked);
        bmp.Save(path, ImageFormat.Png);
    }
    static byte ToByte(float x) { return (byte)Math.Min(255, Math.Max(0, (int)(x + .5f))); }
    static byte[] tex = new byte[512 * 512 * 4];
    class Mesh { public float[] xy, uv, col; public int[] tri; }
    static void Draw(Mesh m, float[] buf, int W, int H, int ox, int oy)
    {
        var xy = Array.ConvertAll(m.xy, t => t * 1.5f); var uv = m.uv;
        for (int i = 0; i < m.tri.Length; i += 3)
        {
            int a = m.tri[i] * 2, b = m.tri[i + 1] * 2, c = m.tri[i + 2] * 2;
            double ax = ox + xy[a], ay = oy - xy[a + 1];
            double bx = ox + xy[b], by = oy - xy[b + 1];
            double cx = ox + xy[c], cy = oy - xy[c + 1];
            double det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
            if (Math.Abs(det) < 1e-6) continue;
            int left = (int)Math.Floor(Math.Min(ax, Math.Min(bx, cx))), right = (int)Math.Ceiling(Math.Max(ax, Math.Max(bx, cx)));
            int top = (int)Math.Floor(Math.Min(ay, Math.Min(by, cy))), bottom = (int)Math.Ceiling(Math.Max(ay, Math.Max(by, cy)));
            if (left < 0 || right > W || top < 0 || bottom > H) throw new Exception("bound");
            for (int y = top; y < bottom; y++)
                for (int x = left; x < right; x++)
                {
                    double qx = x + .5 - cx, qy = y + .5 - cy;
                    double wa = ((by - cy) * qx + (cx - bx) * qy) / det;
                    double wb = ((cy - ay) * qx + (ax - cx) * qy) / det;
                    double wc = 1 - wa - wb;
                    if (wa < 0 || wb < 0 || wc < 0) continue;
                    double u = (wa * uv[a] + wb * uv[b] + wc * uv[c]) * 512 - .5;
                    double v = (wa * uv[a + 1] + wb * uv[b + 1] + wc * uv[c + 1]) * 512 - .5;
                    int ui = (int)Math.Floor(u), vi = (int)Math.Floor(v);
                    float du = (float)(u - ui), dv = (float)(v - vi);
                    int p = ((ui & 511) + (vi & 511) * 512) * 4, q = (((ui + 1) & 511) + (vi & 511) * 512) * 4, r = (p + 2048) & 1048575, s = (q + 2048) & 1048575;
                    int ptr = (y * W + x) * 4;
                    float keep = 1;
                    for (int k = 3; k >= 0; k--)
                    {
                        float src = (((1 - du) * tex[p + k] + du * tex[q + k]) * (1 - dv) + ((1 - du) * tex[r + k] + du * tex[s + k]) * dv) * m.col[k];
                        if (k == 3) keep = 1 - src / 255;
                        buf[ptr + k] = src + keep * buf[ptr + k];
                    }
                }
        }
    }
}
