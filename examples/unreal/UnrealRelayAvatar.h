#pragma once
// Copy this and RelayFrame.hpp into your UE5 C++ module.
// Call Receive on the game thread with one avatar instance per authenticated peer.
#include "Components/SceneComponent.h"
#include "Containers/Array.h"
#include "RelayFrame.hpp"

class FVRRelayAvatar {
    vr_relay::Receiver Receiver;
    static void Apply(USceneComponent* Component,const std::optional<vr_relay::Transform>& Pose) {
        if (!IsValid(Component)) return;
        Component->SetVisibility(Pose.has_value(),true);
        if (!Pose) return;
        const auto P=vr_relay::UnrealTransform(*Pose);
        Component->SetRelativeLocationAndRotation(FVector(P.x,P.y,P.z), FQuat(P.qx,P.qy,P.qz,P.qw));
    }
public:
    bool Receive(const TArray<uint8>& Bytes,USceneComponent* Head,USceneComponent* Left,USceneComponent* Right) {
        const auto Frame=Receiver.Accept(Bytes.GetData(),Bytes.Num());
        if (!Frame) return false;
        Apply(Head,Frame->poses[0]); Apply(Left,Frame->poses[1]); Apply(Right,Frame->poses[2]);
        return true;
    }
    void ResetStream(USceneComponent* Head,USceneComponent* Left,USceneComponent* Right) {
        Receiver.Reset(); Apply(Head,{}); Apply(Left,{}); Apply(Right,{});
    }
};
