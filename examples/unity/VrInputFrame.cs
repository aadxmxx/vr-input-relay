// Dependency-free v1 reader and per-peer sequence filter. Unity Mono/.NET compatible.
using System;

namespace VrInputRelay
{
    public struct Pose
    {
        public double X, Y, Z, Qx, Qy, Qz, Qw;
        // Convert WebXR right-handed, -Z forward, to Unity +Z forward.
        public Pose ToUnity() => new Pose { X=X, Y=Y, Z=-Z, Qx=-Qx, Qy=-Qy, Qz=Qz, Qw=Qw };
    }

    public sealed class Frame
    {
        public const int Bytes = 58;
        public ushort Sequence, Buttons;
        public uint Timestamp;
        public Pose? Head, Left, Right;
        public double LeftTrigger, LeftGrip, RightTrigger, RightGrip;

        static ushort U16(byte[] p, int offset) => (ushort)(p[offset] | (p[offset+1] << 8));
        static short S16(byte[] p, int offset) => unchecked((short)U16(p, offset));

        static bool TryPose(byte[] p, int offset, out Pose? pose)
        {
            pose = null;
            var x=S16(p,offset); var y=S16(p,offset+2); var z=S16(p,offset+4);
            var qx=S16(p,offset+6); var qy=S16(p,offset+8);
            var qz=S16(p,offset+10); var qw=S16(p,offset+12);
            if (x==short.MinValue || y==short.MinValue || z==short.MinValue ||
                qx==short.MinValue || qy==short.MinValue || qz==short.MinValue || qw==short.MinValue)
                return false;
            double a=qx/32767.0, b=qy/32767.0, c=qz/32767.0, d=qw/32767.0;
            double norm=Math.Sqrt(a*a+b*b+c*c+d*d);
            if (Math.Abs(norm-1)>0.0001) return false;
            pose=new Pose {X=x/1000.0,Y=y/1000.0,Z=z/1000.0,Qx=a/norm,Qy=b/norm,Qz=c/norm,Qw=d/norm};
            return true;
        }

        // No exception or sequence-state change on malformed network input.
        public static bool TryDecode(byte[] packet, out Frame frame)
        {
            frame=null;
            if (packet==null || packet.Length!=Bytes || packet[0]!=0x56 ||
                packet[1]!=0x52 || packet[2]!=1 || (packet[3]&0xf8)!=0)
                return false;
            var f=new Frame {Sequence=U16(packet,4), Timestamp=(uint)U16(packet,6)|((uint)U16(packet,8)<<16),
                LeftTrigger=packet[52]/255.0,LeftGrip=packet[53]/255.0,
                RightTrigger=packet[54]/255.0,RightGrip=packet[55]/255.0,Buttons=U16(packet,56)};
            if (((packet[3]&1)!=0 && !TryPose(packet,10,out f.Head)) ||
                ((packet[3]&2)!=0 && !TryPose(packet,24,out f.Left)) ||
                ((packet[3]&4)!=0 && !TryPose(packet,38,out f.Right))) return false;
            frame=f;
            return true;
        }
    }

    public sealed class Receiver
    {
        ushort? last;
        public Frame Accept(byte[] bytes)
        {
            if (!Frame.TryDecode(bytes,out Frame frame)) return null;
            if (last.HasValue)
            {
                int delta=(frame.Sequence-last.Value+65536)%65536;
                if (delta==0 || delta>=32768) return null;
            }
            last=frame.Sequence;
            return frame;
        }
        public void Reset() => last=null;
    }
}
