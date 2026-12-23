trigger Evt_Probe on Sb_Event__e (after insert) {
    Evt_Log.run();
}
