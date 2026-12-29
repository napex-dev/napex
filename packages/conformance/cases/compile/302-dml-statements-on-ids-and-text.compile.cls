// DML statements on an Id, a List<Id>, a Set<Id> and a String, with and without as user and as system (issue 72).
public class Sb_DmlOnId0C {
  void m0(Id p) { insert p; }
  void m1(Id p) { insert as user p; }
  void m2(Id p) { insert as system p; }
  void m3(Id p) { update p; }
  void m4(Id p) { update as user p; }
  void m5(Id p) { update as system p; }
  void m6(Id p) { upsert p; }
  void m7(Id p) { upsert as user p; }
  void m8(Id p) { upsert as system p; }
  void m9(Id p) { delete p; }
  void m10(Id p) { delete as user p; }
  void m11(Id p) { delete as system p; }
  void m12(Id p) { undelete p; }
  void m13(Id p) { undelete as user p; }
  void m14(Id p) { undelete as system p; }
}
// next class
public class Sb_DmlOnId1C {
  void m15(List<Id> p) { insert p; }
  void m16(List<Id> p) { insert as user p; }
  void m17(List<Id> p) { insert as system p; }
  void m18(List<Id> p) { update p; }
  void m19(List<Id> p) { update as user p; }
  void m20(List<Id> p) { update as system p; }
  void m21(List<Id> p) { upsert p; }
  void m22(List<Id> p) { upsert as user p; }
  void m23(List<Id> p) { upsert as system p; }
  void m24(List<Id> p) { delete p; }
  void m25(List<Id> p) { delete as user p; }
  void m26(List<Id> p) { delete as system p; }
  void m27(List<Id> p) { undelete p; }
  void m28(List<Id> p) { undelete as user p; }
  void m29(List<Id> p) { undelete as system p; }
}
// next class
public class Sb_DmlOnId2C {
  void m30(Set<Id> p) { insert p; }
  void m31(Set<Id> p) { insert as user p; }
  void m32(Set<Id> p) { insert as system p; }
  void m33(Set<Id> p) { update p; }
  void m34(Set<Id> p) { update as user p; }
  void m35(Set<Id> p) { update as system p; }
  void m36(Set<Id> p) { upsert p; }
  void m37(Set<Id> p) { upsert as user p; }
  void m38(Set<Id> p) { upsert as system p; }
  void m39(Set<Id> p) { delete p; }
  void m40(Set<Id> p) { delete as user p; }
  void m41(Set<Id> p) { delete as system p; }
  void m42(Set<Id> p) { undelete p; }
  void m43(Set<Id> p) { undelete as user p; }
  void m44(Set<Id> p) { undelete as system p; }
}
// next class
public class Sb_DmlOnId3C {
  void m45(String p) { insert p; }
  void m46(String p) { insert as user p; }
  void m47(String p) { insert as system p; }
  void m48(String p) { update p; }
  void m49(String p) { update as user p; }
  void m50(String p) { update as system p; }
  void m51(String p) { upsert p; }
  void m52(String p) { upsert as user p; }
  void m53(String p) { upsert as system p; }
  void m54(String p) { delete p; }
  void m55(String p) { delete as user p; }
  void m56(String p) { delete as system p; }
  void m57(String p) { undelete p; }
  void m58(String p) { undelete as user p; }
  void m59(String p) { undelete as system p; }
}
