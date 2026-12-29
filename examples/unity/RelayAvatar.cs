// Place under Assets/ in Unity with VrInputFrame.cs. Invoke on the Unity main thread.
using UnityEngine;
namespace VrInputRelay
{
    public sealed class RelayAvatar : MonoBehaviour
    {
        public Transform head, left, right;
        readonly Receiver receiver = new Receiver();
        // One avatar and one Receiver per authenticated remote stream.
        public void Receive(byte[] packet)
        {
            var frame=receiver.Accept(packet);
            if (frame==null) return;
            Apply(head,frame.Head); Apply(left,frame.Left); Apply(right,frame.Right);
        }
        public void ResetStream()
        {
            receiver.Reset(); Apply(head,null); Apply(left,null); Apply(right,null);
        }
        static void Apply(Transform target, Pose? pose)
        {
            if (!target) return;
            target.gameObject.SetActive(pose.HasValue);
            if (!pose.HasValue) return;
            var p=pose.Value.ToUnity();
            target.localPosition=new Vector3((float)p.X,(float)p.Y,(float)p.Z);
            target.localRotation=new Quaternion((float)p.Qx,(float)p.Qy,(float)p.Qz,(float)p.Qw);
        }
    }
}
