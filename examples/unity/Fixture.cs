using System;
using VrInputRelay;
public static class Fixture
{
    static void Check(bool valid) { if (!valid) throw new Exception("Fixture check failed"); }
    public static void Main()
    {
        byte[] p = new byte[Frame.Bytes];
        byte[] header = {0x56,0x52,1,1,1,0,0xe8,3,0,0,0,0,0xe8,3,0,0,0,0,0,0,0,0,0xff,0x7f};
        Array.Copy(header,p,header.Length);
        Check(Frame.TryDecode(p,out Frame f) && f.Sequence==1 && f.Timestamp==1000);
        Check(f.Head.HasValue && f.Head.Value.Y==1 && f.Head.Value.Qw==1 && !f.Left.HasValue);
        var mapped=new Pose {X=1,Y=2,Z=-3,Qx=0.5,Qy=0.5,Qz=0.5,Qw=0.5}.ToUnity();
        Check(mapped.Z==3 && mapped.Qx==-0.5 && mapped.Qz==0.5);
        var r = new Receiver();
        p[4]=255; p[5]=255; Check(r.Accept(p)!=null);
        p[4]=0; p[5]=0; Check(r.Accept(p)!=null && r.Accept(p)==null);
        p[4]=1; p[22]=0; p[23]=0; Check(r.Accept(p)==null);
        p[3]=0; Check(r.Accept(p)!=null);
        p[3]=128; Check(!Frame.TryDecode(p,out f));
        Check(!Frame.TryDecode(new byte[57],out f));
        Check(!Frame.TryDecode(null,out f));
        r.Reset(); p[3]=0; Check(r.Accept(p)!=null);
        Console.WriteLine("C# fixture, wraparound, rejection, conversion passed.");
    }
}
