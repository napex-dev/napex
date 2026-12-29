public class Sb_Qb_Query_0C {
  void m0(Case p0) { insert p0; }
  void m1(Set<Case> p0) { insert p0; }
  void m2(Map<Id, Case> p0) { insert p0; }
  void m3(List<Object> p0) { insert p0; }
  void m4(Id p0) { insert p0; }
  void m5(String p0) { insert p0; }
  void m6(Object p0) { insert p0; }
  void m7(Integer p0) { insert p0; }
  void m8(Version p0) { insert p0; }
  void m9(AggregateResult p0) { insert p0; }
  void m10(List<AggregateResult> p0) { insert p0; }
  void m11() { insert null; }
  void m12() { insert new Case(); }
  void m13() { insert new List<Case>(); }
  void m14() { insert [SELECT Id FROM Case LIMIT 1]; }
  void m15() { insert (Case) null; }
  void m16() { insert new Map<Id, Case>().values(); }
  void m17(Case p0) { insert as user p0; }
  void m18() { insert as user new Case(); }
  void m19() { insert as user new List<Case>(); }
  void m20() { insert as user [SELECT Id FROM Case LIMIT 1]; }
  void m21() { insert as user (Case) null; }
  void m22() { insert as user new Map<Id, Case>().values(); }
  void m23(Case p0) { insert as system p0; }
  void m24() { insert as system new Case(); }
  void m25() { insert as system new List<Case>(); }
  void m26() { insert as system [SELECT Id FROM Case LIMIT 1]; }
  void m27() { insert as system (Case) null; }
  void m28() { insert as system new Map<Id, Case>().values(); }
  void m29(Case p0) { update p0; }
  void m30(AggregateResult p0) { update p0; }
  void m31(List<AggregateResult> p0) { update p0; }
  void m32() { update new Case(); }
  void m33() { update new List<Case>(); }
  void m34() { update [SELECT Id FROM Case LIMIT 1]; }
  void m35() { update (Case) null; }
  void m36() { update new Map<Id, Case>().values(); }
  void m37(Case p0) { update as user p0; }
  void m38() { update as user new Case(); }
  void m39() { update as user new List<Case>(); }
  void m40() { update as user [SELECT Id FROM Case LIMIT 1]; }
  void m41() { update as user (Case) null; }
  void m42() { update as user new Map<Id, Case>().values(); }
  void m43(Case p0) { update as system p0; }
  void m44() { update as system new Case(); }
  void m45() { update as system new List<Case>(); }
  void m46() { update as system [SELECT Id FROM Case LIMIT 1]; }
  void m47() { update as system (Case) null; }
  void m48() { update as system new Map<Id, Case>().values(); }
  void m49(Case p0) { upsert p0; }
  void m50() { upsert new Case(); }
  void m51() { upsert new List<Case>(); }
  void m52() { upsert [SELECT Id FROM Case LIMIT 1]; }
  void m53() { upsert [SELECT COUNT(Id) FROM Case]; }
  void m54() { upsert (Case) null; }
  void m55() { upsert new Map<Id, Case>().values(); }
  void m56(Case p0) { upsert as user p0; }
  void m57() { upsert as user new Case(); }
  void m58() { upsert as user new List<Case>(); }
  void m59() { upsert as user [SELECT Id FROM Case LIMIT 1]; }
  void m60() { upsert as user [SELECT COUNT(Id) FROM Case]; }
  void m61() { upsert as user (Case) null; }
  void m62() { upsert as user new Map<Id, Case>().values(); }
  void m63(Case p0) { upsert as system p0; }
  void m64() { upsert as system new Case(); }
  void m65() { upsert as system new List<Case>(); }
  void m66() { upsert as system [SELECT Id FROM Case LIMIT 1]; }
  void m67() { upsert as system [SELECT COUNT(Id) FROM Case]; }
  void m68() { upsert as system (Case) null; }
  void m69() { upsert as system new Map<Id, Case>().values(); }
  void m70(Case p0) { delete p0; }
  void m71(AggregateResult p0) { delete p0; }
  void m72(List<AggregateResult> p0) { delete p0; }
  void m73() { delete new Case(); }
  void m74() { delete new List<Case>(); }
  void m75() { delete [SELECT Id FROM Case LIMIT 1]; }
  void m76() { delete (Case) null; }
  void m77() { delete new Map<Id, Case>().values(); }
  void m78(Case p0) { delete as user p0; }
  void m79() { delete as user new Case(); }
  void m80() { delete as user new List<Case>(); }
  void m81() { delete as user [SELECT Id FROM Case LIMIT 1]; }
  void m82() { delete as user (Case) null; }
  void m83() { delete as user new Map<Id, Case>().values(); }
  void m84(Case p0) { delete as system p0; }
  void m85() { delete as system new Case(); }
  void m86() { delete as system new List<Case>(); }
  void m87() { delete as system [SELECT Id FROM Case LIMIT 1]; }
  void m88() { delete as system (Case) null; }
  void m89() { delete as system new Map<Id, Case>().values(); }
  void m90(Case p0) { undelete p0; }
  void m91(AggregateResult p0) { undelete p0; }
  void m92(List<AggregateResult> p0) { undelete p0; }
  void m93() { undelete new Case(); }
  void m94() { undelete new List<Case>(); }
  void m95() { undelete [SELECT Id FROM Case LIMIT 1]; }
  void m96() { undelete (Case) null; }
  void m97() { undelete new Map<Id, Case>().values(); }
  void m98(Case p0) { undelete as user p0; }
  void m99() { undelete as user new Case(); }
  void m100() { undelete as user new List<Case>(); }
  void m101() { undelete as user [SELECT Id FROM Case LIMIT 1]; }
  void m102() { undelete as user (Case) null; }
  void m103() { undelete as user new Map<Id, Case>().values(); }
  void m104(Case p0) { undelete as system p0; }
  void m105() { undelete as system new Case(); }
  void m106() { undelete as system new List<Case>(); }
  void m107() { undelete as system [SELECT Id FROM Case LIMIT 1]; }
  void m108() { undelete as system (Case) null; }
  void m109() { undelete as system new Map<Id, Case>().values(); }
  void m110(Case p0) { upsert p0 Case.Id; }
  void m111(SObject p0) { upsert p0 Case.Id; }
  void m112(Case p0) { upsert p0 Case.Subject; }
  void m113(Case p0) { upsert p0 Case.CaseNumber; }
  void m114(Lead p0) { upsert p0 Lead.Email; }
  void m115(Case p0) { upsert as user p0 Case.Id; }
  void m116(Case p0) { upsert p0 Id; }
  void m117(Organization p0) { insert p0; }
  void m118(List<Organization> p0) { insert p0; }
  void m119(Organization p0) { update p0; }
  void m120(List<Organization> p0) { update p0; }
  void m121(Organization p0) { upsert p0; }
  void m122(List<Organization> p0) { upsert p0; }
  void m123(Organization p0) { delete p0; }
  void m124(List<Organization> p0) { delete p0; }
  void m125(Organization p0) { undelete p0; }
  void m126(List<Organization> p0) { undelete p0; }
  void m127(ApexClass p0) { insert p0; }
  void m128(List<ApexClass> p0) { insert p0; }
  void m129(ApexClass p0) { update p0; }
  void m130(List<ApexClass> p0) { update p0; }
  void m131(ApexClass p0) { upsert p0; }
  void m132(List<ApexClass> p0) { upsert p0; }
  void m133(ApexClass p0) { delete p0; }
  void m134(List<ApexClass> p0) { delete p0; }
  void m135(ApexClass p0) { undelete p0; }
  void m136(List<ApexClass> p0) { undelete p0; }
  void m137(CaseHistory p0) { update p0; }
  void m138(List<CaseHistory> p0) { update p0; }
  void m139(CaseHistory p0) { delete p0; }
  void m140(List<CaseHistory> p0) { delete p0; }
  void m141(CaseHistory p0) { undelete p0; }
  void m142(List<CaseHistory> p0) { undelete p0; }
  void m143(LeadStatus p0) { insert p0; }
  void m144(List<LeadStatus> p0) { insert p0; }
  void m145(LeadStatus p0) { update p0; }
  void m146(List<LeadStatus> p0) { update p0; }
  void m147(LeadStatus p0) { upsert p0; }
  void m148(List<LeadStatus> p0) { upsert p0; }
  void m149(LeadStatus p0) { delete p0; }
  void m150(List<LeadStatus> p0) { delete p0; }
  void m151(LeadStatus p0) { undelete p0; }
  void m152(List<LeadStatus> p0) { undelete p0; }
  void m153(Lead p0, Case p1) { merge p0 p1; }
  void m154(Lead p0, Lead p1) { merge p0 p1; }
  void m155(Case p0, Case p1) { merge p0 p1; }
  void m156(Campaign p0, Case p1) { merge p0 p1; }
  void m157(SObject p0, Case p1) { merge p0 p1; }
  void m158(List<Case> p0, Case p1) { merge p0 p1; }
  void m159(Id p0, Case p1) { merge p0 p1; }
  void m160(Object p0, Case p1) { merge p0 p1; }
  void m161(Lead p0) { merge p0 null; }
  void m162(Lead p0) { merge p0 new Lead(); }
  void m163(Lead p0) { merge p0 [SELECT Id FROM Lead LIMIT 1]; }
  void m164(Lead p0, Lead p1) { merge as user p0 p1; }
  void m165(Lead p0) { merge as user p0 null; }
  void m166(Lead p0) { merge as user p0 new Lead(); }
  void m167(Lead p0) { merge as user p0 [SELECT Id FROM Lead LIMIT 1]; }
  void m168(Lead p0, Lead p1) { merge as system p0 p1; }
  void m169(Lead p0) { merge as system p0 null; }
  void m170(Lead p0) { merge as system p0 new Lead(); }
  void m171(Lead p0) { merge as system p0 [SELECT Id FROM Lead LIMIT 1]; }
  void m172(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m173(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id IN :p0]; }
  void m174(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id LIKE :p0]; }
  void m175(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id < :p0]; }
  void m176(Integer p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m177(Long p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m178(Decimal p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m179(Boolean p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m180(Date p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m181(Datetime p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m182(Time p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m183(Blob p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m184(Object p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m185(Case p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m186(Lead p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m187(Exception p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m188(List<SObject> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id IN :p0]; }
  void m189(Map<String, String> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m190(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m191(System.Version p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id = :p0]; }
  void m192(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = :p0]; }
  void m193(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE AccountId LIKE :p0]; }
  void m194(List<Case> p0) { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = :p0]; }
  void m195(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m196(Integer p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m197(Long p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m198(Decimal p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m199(Boolean p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
}
// next class
public class Sb_Qb_Query_1C {
  void m0(Date p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m1(Datetime p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m2(Time p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m3(Blob p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m4(Object p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m5(Case p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m6(Lead p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m7(Exception p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m8(List<SObject> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m9(Map<String, String> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m10(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m11(System.Version p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject = :p0]; }
  void m12(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber = :p0]; }
  void m13(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m14(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate LIKE :p0]; }
  void m15(Integer p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m16(Long p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m17(Decimal p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m18(Boolean p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m19(Date p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m20(Time p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m21(Id p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m22(Blob p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m23(Object p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m24(Case p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m25(Lead p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m26(Exception p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m27(List<SObject> p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m28(Map<String, String> p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m29(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m30(System.Version p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = :p0]; }
  void m31(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m32(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed LIKE :p0]; }
  void m33(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < :p0]; }
  void m34(Integer p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m35(Long p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m36(Decimal p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m37(Boolean p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m38(Date p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m39(Datetime p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m40(Time p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m41(Id p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m42(Blob p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m43(Object p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m44(Case p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m45(Lead p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m46(Exception p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m47(List<SObject> p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m48(Map<String, String> p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m49(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m50(System.Version p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = :p0]; }
  void m51(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE Status = :p0]; }
  void m52(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE Description = :p0]; }
  void m53(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN :p0]; }
  void m54(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE Description LIKE :p0]; }
  void m55(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE Description < :p0]; }
  void m56(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m57(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate LIKE :p0]; }
  void m58(Integer p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m59(Long p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m60(Decimal p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m61(Boolean p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m62(Date p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m63(Datetime p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m64(Time p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m65(Id p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m66(Blob p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m67(Object p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m68(Case p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m69(Lead p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m70(Exception p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m71(List<SObject> p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m72(Map<String, String> p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m73(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m74(System.Version p0) { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = :p0]; }
  void m75(String p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m76(String p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount LIKE :p0]; }
  void m77(Integer p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m78(Boolean p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m79(Date p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m80(Datetime p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m81(Time p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m82(Id p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m83(Blob p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m84(Object p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m85(Case p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m86(Lead p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m87(Exception p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m88(List<SObject> p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m89(Map<String, String> p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m90(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m91(System.Version p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = :p0]; }
  void m92(String p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate LIKE :p0]; }
  void m93(String p0) { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability LIKE :p0]; }
  void m94(String p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m95(String p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime LIKE :p0]; }
  void m96(Integer p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m97(Long p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m98(Decimal p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m99(Boolean p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m100(Date p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m101(Datetime p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m102(Time p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m103(Id p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m104(Blob p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m105(Object p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m106(Case p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m107(Lead p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m108(Exception p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m109(List<SObject> p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m110(Map<String, String> p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m111(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m112(System.Version p0) { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = :p0]; }
  void m113(String p0) { List<SObject> x = [SELECT Id FROM Document WHERE Body = :p0]; }
  void m114(String p0) { List<SObject> x = [SELECT Id FROM Document WHERE Body IN :p0]; }
  void m115(String p0) { List<SObject> x = [SELECT Id FROM Document WHERE Body LIKE :p0]; }
  void m116(String p0) { List<SObject> x = [SELECT Id FROM Document WHERE Body < :p0]; }
  void m117(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m118(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees LIKE :p0]; }
  void m119(Integer p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m120(Long p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m121(Decimal p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m122(Boolean p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m123(Date p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m124(Datetime p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m125(Time p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m126(Id p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m127(Blob p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m128(Object p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m129(Case p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m130(Lead p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m131(Exception p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m132(List<SObject> p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m133(Map<String, String> p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m134(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m135(System.Version p0) { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = :p0]; }
  void m136(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE Address = :p0]; }
  void m137(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN :p0]; }
  void m138(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE Address LIKE :p0]; }
  void m139(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE Address < :p0]; }
  void m140(String p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id != :p0]; }
  void m141(List<String> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id NOT IN :p0]; }
  void m142(List<Lead> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id NOT IN :p0]; }
  void m143(List<List<SObject>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id NOT IN :p0]; }
  void m144(List<List<Object>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id NOT IN :p0]; }
  void m145(List<Set<Integer>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id NOT IN :p0]; }
  void m146(List<List<Decimal>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id NOT IN :p0]; }
  void m147(List<List<Datetime>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id NOT IN :p0]; }
  void m148(List<List<Case>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id NOT IN :p0]; }
  void m149(List<List<Time>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id NOT IN :p0]; }
  void m150(List<List<List<String>>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id NOT IN :p0]; }
  void m151(List<List<Boolean>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Id NOT IN :p0]; }
  void m152(List<Lead> p0) { List<SObject> x = [SELECT Id FROM Case WHERE AccountId NOT IN :p0]; }
  void m153(List<List<SObject>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject NOT IN :p0]; }
  void m154(List<List<Object>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject NOT IN :p0]; }
  void m155(List<Set<Integer>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject NOT IN :p0]; }
  void m156(List<List<Decimal>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject NOT IN :p0]; }
  void m157(List<List<Datetime>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject NOT IN :p0]; }
  void m158(List<List<Case>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject NOT IN :p0]; }
  void m159(List<List<Time>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject NOT IN :p0]; }
  void m160(List<List<List<String>>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject NOT IN :p0]; }
  void m161(List<List<Boolean>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE Subject NOT IN :p0]; }
  void m162(List<List<SObject>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate NOT IN :p0]; }
  void m163(List<List<Object>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate NOT IN :p0]; }
  void m164(List<Set<Integer>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate NOT IN :p0]; }
  void m165(List<List<Decimal>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate NOT IN :p0]; }
  void m166(List<List<Datetime>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate NOT IN :p0]; }
  void m167(List<List<Case>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate NOT IN :p0]; }
  void m168(List<List<Time>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate NOT IN :p0]; }
  void m169(List<List<List<String>>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate NOT IN :p0]; }
  void m170(List<List<Boolean>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate NOT IN :p0]; }
  void m171(List<List<SObject>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed NOT IN :p0]; }
  void m172(List<List<Object>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed NOT IN :p0]; }
  void m173(List<Set<Integer>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed NOT IN :p0]; }
  void m174(List<List<Decimal>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed NOT IN :p0]; }
  void m175(List<List<Datetime>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed NOT IN :p0]; }
  void m176(List<List<Case>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed NOT IN :p0]; }
  void m177(List<List<Time>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed NOT IN :p0]; }
  void m178(List<List<List<String>>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed NOT IN :p0]; }
  void m179(List<List<Boolean>> p0) { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed NOT IN :p0]; }
  void m180(String p0) { List<SObject> x = [SELECT Id FROM Lead WHERE Description != :p0]; }
  void m181(List<String> p0) { List<SObject> x = [SELECT Id FROM Lead WHERE Description NOT IN :p0]; }
  void m182() { List<SObject> x = [SELECT Id FROM Case WHERE Id = 'abc']; }
  void m183() { List<SObject> x = [SELECT Id FROM Case WHERE Id < 'abc']; }
  void m184() { List<SObject> x = [SELECT Id FROM Case WHERE Id IN ('abc')]; }
  void m185() { List<SObject> x = [SELECT Id FROM Case WHERE Id = 1]; }
  void m186() { List<SObject> x = [SELECT Id FROM Case WHERE Id < 1]; }
  void m187() { List<SObject> x = [SELECT Id FROM Case WHERE Id IN (1)]; }
  void m188() { List<SObject> x = [SELECT Id FROM Case WHERE Id = 1.5]; }
  void m189() { List<SObject> x = [SELECT Id FROM Case WHERE Id < 1.5]; }
  void m190() { List<SObject> x = [SELECT Id FROM Case WHERE Id IN (1.5)]; }
  void m191() { List<SObject> x = [SELECT Id FROM Case WHERE Id = true]; }
  void m192() { List<SObject> x = [SELECT Id FROM Case WHERE Id < true]; }
  void m193() { List<SObject> x = [SELECT Id FROM Case WHERE Id IN (true)]; }
  void m194() { List<SObject> x = [SELECT Id FROM Case WHERE Id < null]; }
  void m195() { List<SObject> x = [SELECT Id FROM Case WHERE Id = 2020-01-01]; }
  void m196() { List<SObject> x = [SELECT Id FROM Case WHERE Id < 2020-01-01]; }
  void m197() { List<SObject> x = [SELECT Id FROM Case WHERE Id IN (2020-01-01)]; }
  void m198() { List<SObject> x = [SELECT Id FROM Case WHERE Id = 2020-01-01T00:00:00Z]; }
  void m199() { List<SObject> x = [SELECT Id FROM Case WHERE Id < 2020-01-01T00:00:00Z]; }
}
// next class
public class Sb_Qb_Query_2C {
  void m0() { List<SObject> x = [SELECT Id FROM Case WHERE Id IN (2020-01-01T00:00:00Z)]; }
  void m1() { List<SObject> x = [SELECT Id FROM Case WHERE Id = 12:00:00.000Z]; }
  void m2() { List<SObject> x = [SELECT Id FROM Case WHERE Id < 12:00:00.000Z]; }
  void m3() { List<SObject> x = [SELECT Id FROM Case WHERE Id IN (12:00:00.000Z)]; }
  void m4() { List<SObject> x = [SELECT Id FROM Case WHERE Id = TODAY]; }
  void m5() { List<SObject> x = [SELECT Id FROM Case WHERE Id < TODAY]; }
  void m6() { List<SObject> x = [SELECT Id FROM Case WHERE Id IN (TODAY)]; }
  void m7() { List<SObject> x = [SELECT Id FROM Case WHERE Id = LAST_N_DAYS:3]; }
  void m8() { List<SObject> x = [SELECT Id FROM Case WHERE Id < LAST_N_DAYS:3]; }
  void m9() { List<SObject> x = [SELECT Id FROM Case WHERE Id IN (LAST_N_DAYS:3)]; }
  void m10() { List<SObject> x = [SELECT Id FROM Case WHERE Id = THIS_MONTH]; }
  void m11() { List<SObject> x = [SELECT Id FROM Case WHERE Id < THIS_MONTH]; }
  void m12() { List<SObject> x = [SELECT Id FROM Case WHERE Id IN (THIS_MONTH)]; }
  void m13() { List<SObject> x = [SELECT Id FROM Case WHERE Id LIKE 'a%']; }
  void m14() { List<SObject> x = [SELECT Id FROM Case WHERE Id INCLUDES ('a')]; }
  void m15() { List<SObject> x = [SELECT Id FROM Case WHERE Id EXCLUDES ('a;b')]; }
  void m16() { List<SObject> x = [SELECT Id FROM Case WHERE Id = 'a' AND Id = 1]; }
  void m17() { List<SObject> x = [SELECT Id FROM Case WHERE NOT Id = null]; }
  void m18() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = 'abc']; }
  void m19() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId < 'abc']; }
  void m20() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId IN ('abc')]; }
  void m21() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = 1]; }
  void m22() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId < 1]; }
  void m23() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId IN (1)]; }
  void m24() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = 1.5]; }
  void m25() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId < 1.5]; }
  void m26() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId IN (1.5)]; }
  void m27() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = true]; }
  void m28() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId < true]; }
  void m29() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId IN (true)]; }
  void m30() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId < null]; }
  void m31() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = 2020-01-01]; }
  void m32() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId < 2020-01-01]; }
  void m33() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId IN (2020-01-01)]; }
  void m34() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = 2020-01-01T00:00:00Z]; }
  void m35() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId < 2020-01-01T00:00:00Z]; }
  void m36() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId IN (2020-01-01T00:00:00Z)]; }
  void m37() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = 12:00:00.000Z]; }
  void m38() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId < 12:00:00.000Z]; }
  void m39() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId IN (12:00:00.000Z)]; }
  void m40() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = TODAY]; }
  void m41() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId < TODAY]; }
  void m42() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId IN (TODAY)]; }
  void m43() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = LAST_N_DAYS:3]; }
  void m44() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId < LAST_N_DAYS:3]; }
  void m45() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId IN (LAST_N_DAYS:3)]; }
  void m46() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = THIS_MONTH]; }
  void m47() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId < THIS_MONTH]; }
  void m48() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId IN (THIS_MONTH)]; }
  void m49() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId LIKE 'a%']; }
  void m50() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId INCLUDES ('a')]; }
  void m51() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId EXCLUDES ('a;b')]; }
  void m52() { List<SObject> x = [SELECT Id FROM Case WHERE AccountId = 'a' AND AccountId = 1]; }
  void m53() { List<SObject> x = [SELECT Id FROM Case WHERE Subject = 1]; }
  void m54() { List<SObject> x = [SELECT Id FROM Case WHERE Subject < 1]; }
  void m55() { List<SObject> x = [SELECT Id FROM Case WHERE Subject IN (1)]; }
  void m56() { List<SObject> x = [SELECT Id FROM Case WHERE Subject = 1.5]; }
  void m57() { List<SObject> x = [SELECT Id FROM Case WHERE Subject < 1.5]; }
  void m58() { List<SObject> x = [SELECT Id FROM Case WHERE Subject IN (1.5)]; }
  void m59() { List<SObject> x = [SELECT Id FROM Case WHERE Subject = true]; }
  void m60() { List<SObject> x = [SELECT Id FROM Case WHERE Subject < true]; }
  void m61() { List<SObject> x = [SELECT Id FROM Case WHERE Subject IN (true)]; }
  void m62() { List<SObject> x = [SELECT Id FROM Case WHERE Subject < null]; }
  void m63() { List<SObject> x = [SELECT Id FROM Case WHERE Subject = 2020-01-01]; }
  void m64() { List<SObject> x = [SELECT Id FROM Case WHERE Subject < 2020-01-01]; }
  void m65() { List<SObject> x = [SELECT Id FROM Case WHERE Subject IN (2020-01-01)]; }
  void m66() { List<SObject> x = [SELECT Id FROM Case WHERE Subject = 2020-01-01T00:00:00Z]; }
  void m67() { List<SObject> x = [SELECT Id FROM Case WHERE Subject < 2020-01-01T00:00:00Z]; }
  void m68() { List<SObject> x = [SELECT Id FROM Case WHERE Subject IN (2020-01-01T00:00:00Z)]; }
  void m69() { List<SObject> x = [SELECT Id FROM Case WHERE Subject = 12:00:00.000Z]; }
  void m70() { List<SObject> x = [SELECT Id FROM Case WHERE Subject < 12:00:00.000Z]; }
  void m71() { List<SObject> x = [SELECT Id FROM Case WHERE Subject IN (12:00:00.000Z)]; }
  void m72() { List<SObject> x = [SELECT Id FROM Case WHERE Subject = TODAY]; }
  void m73() { List<SObject> x = [SELECT Id FROM Case WHERE Subject < TODAY]; }
  void m74() { List<SObject> x = [SELECT Id FROM Case WHERE Subject IN (TODAY)]; }
  void m75() { List<SObject> x = [SELECT Id FROM Case WHERE Subject = LAST_N_DAYS:3]; }
  void m76() { List<SObject> x = [SELECT Id FROM Case WHERE Subject < LAST_N_DAYS:3]; }
  void m77() { List<SObject> x = [SELECT Id FROM Case WHERE Subject IN (LAST_N_DAYS:3)]; }
  void m78() { List<SObject> x = [SELECT Id FROM Case WHERE Subject = THIS_MONTH]; }
  void m79() { List<SObject> x = [SELECT Id FROM Case WHERE Subject < THIS_MONTH]; }
  void m80() { List<SObject> x = [SELECT Id FROM Case WHERE Subject IN (THIS_MONTH)]; }
  void m81() { List<SObject> x = [SELECT Id FROM Case WHERE Subject INCLUDES ('a')]; }
  void m82() { List<SObject> x = [SELECT Id FROM Case WHERE Subject EXCLUDES ('a;b')]; }
  void m83() { List<SObject> x = [SELECT Id FROM Case WHERE Subject = 'a' AND Subject = 1]; }
  void m84() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber = 1]; }
  void m85() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber < 1]; }
  void m86() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber IN (1)]; }
  void m87() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber = 1.5]; }
  void m88() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber < 1.5]; }
  void m89() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber IN (1.5)]; }
  void m90() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber = true]; }
  void m91() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber < true]; }
  void m92() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber IN (true)]; }
  void m93() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber < null]; }
  void m94() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber = 2020-01-01]; }
  void m95() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber < 2020-01-01]; }
  void m96() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber IN (2020-01-01)]; }
  void m97() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber = 2020-01-01T00:00:00Z]; }
  void m98() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber < 2020-01-01T00:00:00Z]; }
  void m99() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber IN (2020-01-01T00:00:00Z)]; }
  void m100() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber = 12:00:00.000Z]; }
  void m101() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber < 12:00:00.000Z]; }
  void m102() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber IN (12:00:00.000Z)]; }
  void m103() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber = TODAY]; }
  void m104() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber < TODAY]; }
  void m105() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber IN (TODAY)]; }
  void m106() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber = LAST_N_DAYS:3]; }
  void m107() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber < LAST_N_DAYS:3]; }
  void m108() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber IN (LAST_N_DAYS:3)]; }
  void m109() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber = THIS_MONTH]; }
  void m110() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber < THIS_MONTH]; }
  void m111() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber IN (THIS_MONTH)]; }
  void m112() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber INCLUDES ('a')]; }
  void m113() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber EXCLUDES ('a;b')]; }
  void m114() { List<SObject> x = [SELECT Id FROM Case WHERE CaseNumber = 'a' AND CaseNumber = 1]; }
  void m115() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = 'abc']; }
  void m116() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate < 'abc']; }
  void m117() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate IN ('abc')]; }
  void m118() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = '']; }
  void m119() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate < '']; }
  void m120() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate IN ('')]; }
  void m121() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = 1]; }
  void m122() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate < 1]; }
  void m123() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate IN (1)]; }
  void m124() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = 1.5]; }
  void m125() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate < 1.5]; }
  void m126() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate IN (1.5)]; }
  void m127() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = true]; }
  void m128() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate < true]; }
  void m129() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate IN (true)]; }
  void m130() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate < null]; }
  void m131() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = 2020-01-01]; }
  void m132() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate < 2020-01-01]; }
  void m133() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate IN (2020-01-01)]; }
  void m134() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = 12:00:00.000Z]; }
  void m135() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate < 12:00:00.000Z]; }
  void m136() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate IN (12:00:00.000Z)]; }
  void m137() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = '001000000000001AAA']; }
  void m138() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate < '001000000000001AAA']; }
  void m139() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate IN ('001000000000001AAA')]; }
  void m140() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate LIKE 'a%']; }
  void m141() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate INCLUDES ('a')]; }
  void m142() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate EXCLUDES ('a;b')]; }
  void m143() { List<SObject> x = [SELECT Id FROM Case WHERE ClosedDate = 'a' AND ClosedDate = 1]; }
  void m144() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = 'abc']; }
  void m145() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < 'abc']; }
  void m146() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed IN ('abc')]; }
  void m147() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = '']; }
  void m148() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < '']; }
  void m149() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed IN ('')]; }
  void m150() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = 1]; }
  void m151() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < 1]; }
  void m152() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed IN (1)]; }
  void m153() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = 1.5]; }
  void m154() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < 1.5]; }
  void m155() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed IN (1.5)]; }
  void m156() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < true]; }
  void m157() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < null]; }
  void m158() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = 2020-01-01]; }
  void m159() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < 2020-01-01]; }
  void m160() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed IN (2020-01-01)]; }
  void m161() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = 2020-01-01T00:00:00Z]; }
  void m162() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < 2020-01-01T00:00:00Z]; }
  void m163() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed IN (2020-01-01T00:00:00Z)]; }
  void m164() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = 12:00:00.000Z]; }
  void m165() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < 12:00:00.000Z]; }
  void m166() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed IN (12:00:00.000Z)]; }
  void m167() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = TODAY]; }
  void m168() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < TODAY]; }
  void m169() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed IN (TODAY)]; }
  void m170() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = LAST_N_DAYS:3]; }
  void m171() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < LAST_N_DAYS:3]; }
  void m172() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed IN (LAST_N_DAYS:3)]; }
  void m173() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = THIS_MONTH]; }
  void m174() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < THIS_MONTH]; }
  void m175() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed IN (THIS_MONTH)]; }
  void m176() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = '001000000000001AAA']; }
  void m177() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed < '001000000000001AAA']; }
  void m178() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed IN ('001000000000001AAA')]; }
  void m179() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed LIKE 'a%']; }
  void m180() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed INCLUDES ('a')]; }
  void m181() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed EXCLUDES ('a;b')]; }
  void m182() { List<SObject> x = [SELECT Id FROM Case WHERE IsClosed = 'a' AND IsClosed = 1]; }
  void m183() { List<SObject> x = [SELECT Id FROM Case WHERE Status = 1]; }
  void m184() { List<SObject> x = [SELECT Id FROM Case WHERE Status < 1]; }
  void m185() { List<SObject> x = [SELECT Id FROM Case WHERE Status IN (1)]; }
  void m186() { List<SObject> x = [SELECT Id FROM Case WHERE Status = 1.5]; }
  void m187() { List<SObject> x = [SELECT Id FROM Case WHERE Status < 1.5]; }
  void m188() { List<SObject> x = [SELECT Id FROM Case WHERE Status IN (1.5)]; }
  void m189() { List<SObject> x = [SELECT Id FROM Case WHERE Status = true]; }
  void m190() { List<SObject> x = [SELECT Id FROM Case WHERE Status < true]; }
  void m191() { List<SObject> x = [SELECT Id FROM Case WHERE Status IN (true)]; }
  void m192() { List<SObject> x = [SELECT Id FROM Case WHERE Status < null]; }
  void m193() { List<SObject> x = [SELECT Id FROM Case WHERE Status = 2020-01-01]; }
  void m194() { List<SObject> x = [SELECT Id FROM Case WHERE Status < 2020-01-01]; }
  void m195() { List<SObject> x = [SELECT Id FROM Case WHERE Status IN (2020-01-01)]; }
  void m196() { List<SObject> x = [SELECT Id FROM Case WHERE Status = 2020-01-01T00:00:00Z]; }
  void m197() { List<SObject> x = [SELECT Id FROM Case WHERE Status < 2020-01-01T00:00:00Z]; }
  void m198() { List<SObject> x = [SELECT Id FROM Case WHERE Status IN (2020-01-01T00:00:00Z)]; }
  void m199() { List<SObject> x = [SELECT Id FROM Case WHERE Status = 12:00:00.000Z]; }
}
// next class
public class Sb_Qb_Query_3C {
  void m0() { List<SObject> x = [SELECT Id FROM Case WHERE Status < 12:00:00.000Z]; }
  void m1() { List<SObject> x = [SELECT Id FROM Case WHERE Status IN (12:00:00.000Z)]; }
  void m2() { List<SObject> x = [SELECT Id FROM Case WHERE Status = TODAY]; }
  void m3() { List<SObject> x = [SELECT Id FROM Case WHERE Status < TODAY]; }
  void m4() { List<SObject> x = [SELECT Id FROM Case WHERE Status IN (TODAY)]; }
  void m5() { List<SObject> x = [SELECT Id FROM Case WHERE Status = LAST_N_DAYS:3]; }
  void m6() { List<SObject> x = [SELECT Id FROM Case WHERE Status < LAST_N_DAYS:3]; }
  void m7() { List<SObject> x = [SELECT Id FROM Case WHERE Status IN (LAST_N_DAYS:3)]; }
  void m8() { List<SObject> x = [SELECT Id FROM Case WHERE Status = THIS_MONTH]; }
  void m9() { List<SObject> x = [SELECT Id FROM Case WHERE Status < THIS_MONTH]; }
  void m10() { List<SObject> x = [SELECT Id FROM Case WHERE Status IN (THIS_MONTH)]; }
  void m11() { List<SObject> x = [SELECT Id FROM Case WHERE Status INCLUDES ('a')]; }
  void m12() { List<SObject> x = [SELECT Id FROM Case WHERE Status EXCLUDES ('a;b')]; }
  void m13() { List<SObject> x = [SELECT Id FROM Case WHERE Status = 'a' AND Status = 1]; }
  void m14() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = 'abc']; }
  void m15() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < 'abc']; }
  void m16() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN ('abc')]; }
  void m17() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = '']; }
  void m18() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < '']; }
  void m19() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN ('')]; }
  void m20() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = 1]; }
  void m21() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < 1]; }
  void m22() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN (1)]; }
  void m23() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = 1.5]; }
  void m24() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < 1.5]; }
  void m25() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN (1.5)]; }
  void m26() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = true]; }
  void m27() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < true]; }
  void m28() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN (true)]; }
  void m29() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = null]; }
  void m30() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < null]; }
  void m31() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN (null)]; }
  void m32() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = 2020-01-01]; }
  void m33() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < 2020-01-01]; }
  void m34() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN (2020-01-01)]; }
  void m35() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = 2020-01-01T00:00:00Z]; }
  void m36() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < 2020-01-01T00:00:00Z]; }
  void m37() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN (2020-01-01T00:00:00Z)]; }
  void m38() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = 12:00:00.000Z]; }
  void m39() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < 12:00:00.000Z]; }
  void m40() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN (12:00:00.000Z)]; }
  void m41() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = TODAY]; }
  void m42() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < TODAY]; }
  void m43() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN (TODAY)]; }
  void m44() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = LAST_N_DAYS:3]; }
  void m45() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < LAST_N_DAYS:3]; }
  void m46() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN (LAST_N_DAYS:3)]; }
  void m47() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = THIS_MONTH]; }
  void m48() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < THIS_MONTH]; }
  void m49() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN (THIS_MONTH)]; }
  void m50() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = '001000000000001AAA']; }
  void m51() { List<SObject> x = [SELECT Id FROM Lead WHERE Description < '001000000000001AAA']; }
  void m52() { List<SObject> x = [SELECT Id FROM Lead WHERE Description IN ('001000000000001AAA')]; }
  void m53() { List<SObject> x = [SELECT Id FROM Lead WHERE Description LIKE 'a%']; }
  void m54() { List<SObject> x = [SELECT Id FROM Lead WHERE Description INCLUDES ('a')]; }
  void m55() { List<SObject> x = [SELECT Id FROM Lead WHERE Description EXCLUDES ('a;b')]; }
  void m56() { List<SObject> x = [SELECT Id FROM Lead WHERE Description = 'a' AND Description = 1]; }
  void m57() { List<SObject> x = [SELECT Id FROM Lead WHERE NOT Description = null]; }
  void m58() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = 'abc']; }
  void m59() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate < 'abc']; }
  void m60() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate IN ('abc')]; }
  void m61() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = '']; }
  void m62() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate < '']; }
  void m63() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate IN ('')]; }
  void m64() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = 1]; }
  void m65() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate < 1]; }
  void m66() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate IN (1)]; }
  void m67() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = 1.5]; }
  void m68() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate < 1.5]; }
  void m69() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate IN (1.5)]; }
  void m70() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = true]; }
  void m71() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate < true]; }
  void m72() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate IN (true)]; }
  void m73() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate < null]; }
  void m74() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = 2020-01-01T00:00:00Z]; }
  void m75() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate < 2020-01-01T00:00:00Z]; }
  void m76() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate IN (2020-01-01T00:00:00Z)]; }
  void m77() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = 12:00:00.000Z]; }
  void m78() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate < 12:00:00.000Z]; }
  void m79() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate IN (12:00:00.000Z)]; }
  void m80() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = '001000000000001AAA']; }
  void m81() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate < '001000000000001AAA']; }
  void m82() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate IN ('001000000000001AAA')]; }
  void m83() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate LIKE 'a%']; }
  void m84() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate INCLUDES ('a')]; }
  void m85() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate EXCLUDES ('a;b')]; }
  void m86() { List<SObject> x = [SELECT Id FROM Lead WHERE ConvertedDate = 'a' AND ConvertedDate = 1]; }
  void m87() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = 'abc']; }
  void m88() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount < 'abc']; }
  void m89() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount IN ('abc')]; }
  void m90() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = '']; }
  void m91() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount < '']; }
  void m92() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount IN ('')]; }
  void m93() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = true]; }
  void m94() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount < true]; }
  void m95() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount IN (true)]; }
  void m96() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount < null]; }
  void m97() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = 2020-01-01]; }
  void m98() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount < 2020-01-01]; }
  void m99() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount IN (2020-01-01)]; }
  void m100() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = 2020-01-01T00:00:00Z]; }
  void m101() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount < 2020-01-01T00:00:00Z]; }
  void m102() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount IN (2020-01-01T00:00:00Z)]; }
  void m103() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = 12:00:00.000Z]; }
  void m104() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount < 12:00:00.000Z]; }
  void m105() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount IN (12:00:00.000Z)]; }
  void m106() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = TODAY]; }
  void m107() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount < TODAY]; }
  void m108() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount IN (TODAY)]; }
  void m109() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = LAST_N_DAYS:3]; }
  void m110() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount < LAST_N_DAYS:3]; }
  void m111() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount IN (LAST_N_DAYS:3)]; }
  void m112() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = THIS_MONTH]; }
  void m113() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount < THIS_MONTH]; }
  void m114() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount IN (THIS_MONTH)]; }
  void m115() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = '001000000000001AAA']; }
  void m116() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount < '001000000000001AAA']; }
  void m117() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount IN ('001000000000001AAA')]; }
  void m118() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount LIKE 'a%']; }
  void m119() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount INCLUDES ('a')]; }
  void m120() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount EXCLUDES ('a;b')]; }
  void m121() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Amount = 'a' AND Amount = 1]; }
  void m122() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate = 'abc']; }
  void m123() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate < 'abc']; }
  void m124() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate IN ('abc')]; }
  void m125() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate = '']; }
  void m126() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate < '']; }
  void m127() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate IN ('')]; }
  void m128() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate = 1]; }
  void m129() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate < 1]; }
  void m130() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate IN (1)]; }
  void m131() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate = 1.5]; }
  void m132() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate < 1.5]; }
  void m133() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate IN (1.5)]; }
  void m134() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate = true]; }
  void m135() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate < true]; }
  void m136() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate IN (true)]; }
  void m137() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate < null]; }
  void m138() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate = 2020-01-01T00:00:00Z]; }
  void m139() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate < 2020-01-01T00:00:00Z]; }
  void m140() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate IN (2020-01-01T00:00:00Z)]; }
  void m141() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate = 12:00:00.000Z]; }
  void m142() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate < 12:00:00.000Z]; }
  void m143() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate IN (12:00:00.000Z)]; }
  void m144() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate = '001000000000001AAA']; }
  void m145() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate < '001000000000001AAA']; }
  void m146() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate IN ('001000000000001AAA')]; }
  void m147() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate LIKE 'a%']; }
  void m148() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate INCLUDES ('a')]; }
  void m149() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate EXCLUDES ('a;b')]; }
  void m150() { List<SObject> x = [SELECT Id FROM Opportunity WHERE CloseDate = 'a' AND CloseDate = 1]; }
  void m151() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability = 'abc']; }
  void m152() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability < 'abc']; }
  void m153() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability IN ('abc')]; }
  void m154() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability = '']; }
  void m155() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability < '']; }
  void m156() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability IN ('')]; }
  void m157() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability = true]; }
  void m158() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability < true]; }
  void m159() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability IN (true)]; }
  void m160() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability < null]; }
  void m161() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability = 2020-01-01]; }
  void m162() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability < 2020-01-01]; }
  void m163() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability IN (2020-01-01)]; }
  void m164() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability = 2020-01-01T00:00:00Z]; }
  void m165() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability < 2020-01-01T00:00:00Z]; }
  void m166() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability IN (2020-01-01T00:00:00Z)]; }
  void m167() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability = 12:00:00.000Z]; }
  void m168() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability < 12:00:00.000Z]; }
  void m169() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability IN (12:00:00.000Z)]; }
  void m170() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability = TODAY]; }
  void m171() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability < TODAY]; }
  void m172() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability IN (TODAY)]; }
  void m173() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability = LAST_N_DAYS:3]; }
  void m174() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability < LAST_N_DAYS:3]; }
  void m175() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability IN (LAST_N_DAYS:3)]; }
  void m176() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability = THIS_MONTH]; }
  void m177() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability < THIS_MONTH]; }
  void m178() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability IN (THIS_MONTH)]; }
  void m179() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability = '001000000000001AAA']; }
  void m180() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability < '001000000000001AAA']; }
  void m181() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability IN ('001000000000001AAA')]; }
  void m182() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability LIKE 'a%']; }
  void m183() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability INCLUDES ('a')]; }
  void m184() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability EXCLUDES ('a;b')]; }
  void m185() { List<SObject> x = [SELECT Id FROM Opportunity WHERE Probability = 'a' AND Probability = 1]; }
  void m186() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = 'abc']; }
  void m187() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime < 'abc']; }
  void m188() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime IN ('abc')]; }
  void m189() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = '']; }
  void m190() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime < '']; }
  void m191() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime IN ('')]; }
  void m192() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = 1]; }
  void m193() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime < 1]; }
  void m194() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime IN (1)]; }
  void m195() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = 1.5]; }
  void m196() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime < 1.5]; }
  void m197() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime IN (1.5)]; }
  void m198() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = true]; }
  void m199() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime < true]; }
}
// next class
public class Sb_Qb_Query_4C {
  void m0() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime IN (true)]; }
  void m1() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime < null]; }
  void m2() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = 2020-01-01]; }
  void m3() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime < 2020-01-01]; }
  void m4() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime IN (2020-01-01)]; }
  void m5() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = 2020-01-01T00:00:00Z]; }
  void m6() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime < 2020-01-01T00:00:00Z]; }
  void m7() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime IN (2020-01-01T00:00:00Z)]; }
  void m8() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = TODAY]; }
  void m9() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime < TODAY]; }
  void m10() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime IN (TODAY)]; }
  void m11() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = LAST_N_DAYS:3]; }
  void m12() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime < LAST_N_DAYS:3]; }
  void m13() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime IN (LAST_N_DAYS:3)]; }
  void m14() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = THIS_MONTH]; }
  void m15() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime < THIS_MONTH]; }
  void m16() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime IN (THIS_MONTH)]; }
  void m17() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = '001000000000001AAA']; }
  void m18() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime < '001000000000001AAA']; }
  void m19() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime IN ('001000000000001AAA')]; }
  void m20() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime LIKE 'a%']; }
  void m21() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime INCLUDES ('a')]; }
  void m22() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime EXCLUDES ('a;b')]; }
  void m23() { List<SObject> x = [SELECT Id FROM BusinessHours WHERE MondayStartTime = 'a' AND MondayStartTime = 1]; }
  void m24() { List<SObject> x = [SELECT Id FROM Document WHERE Body = 'abc']; }
  void m25() { List<SObject> x = [SELECT Id FROM Document WHERE Body < 'abc']; }
  void m26() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN ('abc')]; }
  void m27() { List<SObject> x = [SELECT Id FROM Document WHERE Body = '']; }
  void m28() { List<SObject> x = [SELECT Id FROM Document WHERE Body < '']; }
  void m29() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN ('')]; }
  void m30() { List<SObject> x = [SELECT Id FROM Document WHERE Body = 1]; }
  void m31() { List<SObject> x = [SELECT Id FROM Document WHERE Body < 1]; }
  void m32() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN (1)]; }
  void m33() { List<SObject> x = [SELECT Id FROM Document WHERE Body = 1.5]; }
  void m34() { List<SObject> x = [SELECT Id FROM Document WHERE Body < 1.5]; }
  void m35() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN (1.5)]; }
  void m36() { List<SObject> x = [SELECT Id FROM Document WHERE Body = true]; }
  void m37() { List<SObject> x = [SELECT Id FROM Document WHERE Body < true]; }
  void m38() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN (true)]; }
  void m39() { List<SObject> x = [SELECT Id FROM Document WHERE Body = null]; }
  void m40() { List<SObject> x = [SELECT Id FROM Document WHERE Body < null]; }
  void m41() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN (null)]; }
  void m42() { List<SObject> x = [SELECT Id FROM Document WHERE Body = 2020-01-01]; }
  void m43() { List<SObject> x = [SELECT Id FROM Document WHERE Body < 2020-01-01]; }
  void m44() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN (2020-01-01)]; }
  void m45() { List<SObject> x = [SELECT Id FROM Document WHERE Body = 2020-01-01T00:00:00Z]; }
  void m46() { List<SObject> x = [SELECT Id FROM Document WHERE Body < 2020-01-01T00:00:00Z]; }
  void m47() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN (2020-01-01T00:00:00Z)]; }
  void m48() { List<SObject> x = [SELECT Id FROM Document WHERE Body = 12:00:00.000Z]; }
  void m49() { List<SObject> x = [SELECT Id FROM Document WHERE Body < 12:00:00.000Z]; }
  void m50() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN (12:00:00.000Z)]; }
  void m51() { List<SObject> x = [SELECT Id FROM Document WHERE Body = TODAY]; }
  void m52() { List<SObject> x = [SELECT Id FROM Document WHERE Body < TODAY]; }
  void m53() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN (TODAY)]; }
  void m54() { List<SObject> x = [SELECT Id FROM Document WHERE Body = LAST_N_DAYS:3]; }
  void m55() { List<SObject> x = [SELECT Id FROM Document WHERE Body < LAST_N_DAYS:3]; }
  void m56() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN (LAST_N_DAYS:3)]; }
  void m57() { List<SObject> x = [SELECT Id FROM Document WHERE Body = THIS_MONTH]; }
  void m58() { List<SObject> x = [SELECT Id FROM Document WHERE Body < THIS_MONTH]; }
  void m59() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN (THIS_MONTH)]; }
  void m60() { List<SObject> x = [SELECT Id FROM Document WHERE Body = '001000000000001AAA']; }
  void m61() { List<SObject> x = [SELECT Id FROM Document WHERE Body < '001000000000001AAA']; }
  void m62() { List<SObject> x = [SELECT Id FROM Document WHERE Body IN ('001000000000001AAA')]; }
  void m63() { List<SObject> x = [SELECT Id FROM Document WHERE Body LIKE 'a%']; }
  void m64() { List<SObject> x = [SELECT Id FROM Document WHERE Body INCLUDES ('a')]; }
  void m65() { List<SObject> x = [SELECT Id FROM Document WHERE Body EXCLUDES ('a;b')]; }
  void m66() { List<SObject> x = [SELECT Id FROM Document WHERE Body = 'a' AND Body = 1]; }
  void m67() { List<SObject> x = [SELECT Id FROM Document WHERE NOT Body = null]; }
  void m68() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = 'abc']; }
  void m69() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees < 'abc']; }
  void m70() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees IN ('abc')]; }
  void m71() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = '']; }
  void m72() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees < '']; }
  void m73() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees IN ('')]; }
  void m74() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = 1.5]; }
  void m75() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees < 1.5]; }
  void m76() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees IN (1.5)]; }
  void m77() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = true]; }
  void m78() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees < true]; }
  void m79() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees IN (true)]; }
  void m80() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees < null]; }
  void m81() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = 2020-01-01]; }
  void m82() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees < 2020-01-01]; }
  void m83() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees IN (2020-01-01)]; }
  void m84() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = 2020-01-01T00:00:00Z]; }
  void m85() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees < 2020-01-01T00:00:00Z]; }
  void m86() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees IN (2020-01-01T00:00:00Z)]; }
  void m87() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = 12:00:00.000Z]; }
  void m88() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees < 12:00:00.000Z]; }
  void m89() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees IN (12:00:00.000Z)]; }
  void m90() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = TODAY]; }
  void m91() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees < TODAY]; }
  void m92() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees IN (TODAY)]; }
  void m93() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = LAST_N_DAYS:3]; }
  void m94() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees < LAST_N_DAYS:3]; }
  void m95() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees IN (LAST_N_DAYS:3)]; }
  void m96() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = THIS_MONTH]; }
  void m97() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees < THIS_MONTH]; }
  void m98() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees IN (THIS_MONTH)]; }
  void m99() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = '001000000000001AAA']; }
  void m100() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees < '001000000000001AAA']; }
  void m101() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees IN ('001000000000001AAA')]; }
  void m102() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees LIKE 'a%']; }
  void m103() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees INCLUDES ('a')]; }
  void m104() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees EXCLUDES ('a;b')]; }
  void m105() { List<SObject> x = [SELECT Id FROM Lead WHERE NumberOfEmployees = 'a' AND NumberOfEmployees = 1]; }
  void m106() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = 'abc']; }
  void m107() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < 'abc']; }
  void m108() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN ('abc')]; }
  void m109() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = '']; }
  void m110() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < '']; }
  void m111() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN ('')]; }
  void m112() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = 1]; }
  void m113() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < 1]; }
  void m114() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN (1)]; }
  void m115() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = 1.5]; }
  void m116() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < 1.5]; }
  void m117() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN (1.5)]; }
  void m118() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = true]; }
  void m119() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < true]; }
  void m120() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN (true)]; }
  void m121() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = null]; }
  void m122() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < null]; }
  void m123() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN (null)]; }
  void m124() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = 2020-01-01]; }
  void m125() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < 2020-01-01]; }
  void m126() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN (2020-01-01)]; }
  void m127() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = 2020-01-01T00:00:00Z]; }
  void m128() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < 2020-01-01T00:00:00Z]; }
  void m129() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN (2020-01-01T00:00:00Z)]; }
  void m130() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = 12:00:00.000Z]; }
  void m131() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < 12:00:00.000Z]; }
  void m132() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN (12:00:00.000Z)]; }
  void m133() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = TODAY]; }
  void m134() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < TODAY]; }
  void m135() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN (TODAY)]; }
  void m136() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = LAST_N_DAYS:3]; }
  void m137() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < LAST_N_DAYS:3]; }
  void m138() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN (LAST_N_DAYS:3)]; }
  void m139() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = THIS_MONTH]; }
  void m140() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < THIS_MONTH]; }
  void m141() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN (THIS_MONTH)]; }
  void m142() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = '001000000000001AAA']; }
  void m143() { List<SObject> x = [SELECT Id FROM Lead WHERE Address < '001000000000001AAA']; }
  void m144() { List<SObject> x = [SELECT Id FROM Lead WHERE Address IN ('001000000000001AAA')]; }
  void m145() { List<SObject> x = [SELECT Id FROM Lead WHERE Address LIKE 'a%']; }
  void m146() { List<SObject> x = [SELECT Id FROM Lead WHERE Address INCLUDES ('a')]; }
  void m147() { List<SObject> x = [SELECT Id FROM Lead WHERE Address EXCLUDES ('a;b')]; }
  void m148() { List<SObject> x = [SELECT Id FROM Lead WHERE Address = 'a' AND Address = 1]; }
  void m149() { List<SObject> x = [SELECT Id FROM Lead WHERE NOT Address = null]; }
  void m150() { Object x = [SELECT Id FROM Case ORDER BY Id]; }
  void m151() { Object x = [SELECT Id FROM Case ORDER BY Id DESC NULLS LAST]; }
  void m152() { Object x = [SELECT Id FROM Case GROUP BY Id]; }
  void m153() { Object x = [SELECT COUNT(Id) FROM Case GROUP BY Id]; }
  void m154() { Object x = [SELECT Id FROM Case]; }
  void m155() { Object x = [SELECT COUNT(Id) FROM Case]; }
  void m156() { Object x = [SELECT COUNT_DISTINCT(Id) FROM Case]; }
  void m157() { Object x = [SELECT SUM(Id) FROM Case]; }
  void m158() { Object x = [SELECT AVG(Id) FROM Case]; }
  void m159() { Object x = [SELECT MIN(Id) FROM Case]; }
  void m160() { Object x = [SELECT MAX(Id) FROM Case]; }
  void m161() { Object x = [SELECT CALENDAR_YEAR(Id) FROM Case]; }
  void m162() { Object x = [SELECT HOUR_IN_DAY(Id) FROM Case]; }
  void m163() { Object x = [SELECT DAY_ONLY(Id) FROM Case]; }
  void m164() { Object x = [SELECT toLabel(Id) FROM Case]; }
  void m165() { Object x = [SELECT FORMAT(Id) FROM Case]; }
  void m166() { Object x = [SELECT convertCurrency(Id) FROM Case]; }
  void m167() { Object x = [SELECT CALENDAR_MONTH(Id) FROM Case GROUP BY CALENDAR_MONTH(Id)]; }
  void m168() { Object x = [SELECT Id FROM Case WHERE CALENDAR_MONTH(Id) = 1]; }
  void m169() { Object x = [SELECT DAY_ONLY(Id) FROM Case GROUP BY DAY_ONLY(Id)]; }
  void m170() { Object x = [SELECT Id FROM Case WHERE DAY_ONLY(Id) = 1]; }
  void m171() { Object x = [SELECT Id FROM Case GROUP BY ROLLUP(Id)]; }
  void m172() { Object x = [SELECT COUNT(Id) FROM Case GROUP BY Id HAVING Id != null]; }
  void m173() { Object x = [SELECT COUNT(Id) FROM Case GROUP BY Id ORDER BY Id]; }
  void m174() { Object x = [SELECT Id FROM Case ORDER BY AccountId]; }
  void m175() { Object x = [SELECT AccountId FROM Case GROUP BY AccountId]; }
  void m176() { Object x = [SELECT COUNT(Id) FROM Case GROUP BY AccountId]; }
  void m177() { Object x = [SELECT AccountId FROM Case]; }
  void m178() { Object x = [SELECT COUNT(AccountId) FROM Case]; }
  void m179() { Object x = [SELECT COUNT_DISTINCT(AccountId) FROM Case]; }
  void m180() { Object x = [SELECT SUM(AccountId) FROM Case]; }
  void m181() { Object x = [SELECT AVG(AccountId) FROM Case]; }
  void m182() { Object x = [SELECT MIN(AccountId) FROM Case]; }
  void m183() { Object x = [SELECT MAX(AccountId) FROM Case]; }
  void m184() { Object x = [SELECT CALENDAR_YEAR(AccountId) FROM Case]; }
  void m185() { Object x = [SELECT HOUR_IN_DAY(AccountId) FROM Case]; }
  void m186() { Object x = [SELECT DAY_ONLY(AccountId) FROM Case]; }
  void m187() { Object x = [SELECT toLabel(AccountId) FROM Case]; }
  void m188() { Object x = [SELECT FORMAT(AccountId) FROM Case]; }
  void m189() { Object x = [SELECT convertCurrency(AccountId) FROM Case]; }
  void m190() { Object x = [SELECT CALENDAR_MONTH(AccountId) FROM Case GROUP BY CALENDAR_MONTH(AccountId)]; }
  void m191() { Object x = [SELECT Id FROM Case WHERE CALENDAR_MONTH(AccountId) = 1]; }
  void m192() { Object x = [SELECT DAY_ONLY(AccountId) FROM Case GROUP BY DAY_ONLY(AccountId)]; }
  void m193() { Object x = [SELECT Id FROM Case WHERE DAY_ONLY(AccountId) = 1]; }
  void m194() { Object x = [SELECT AccountId FROM Case GROUP BY ROLLUP(AccountId)]; }
  void m195() { Object x = [SELECT Id FROM Case ORDER BY Subject]; }
  void m196() { Object x = [SELECT Id FROM Case ORDER BY Subject DESC NULLS LAST]; }
  void m197() { Object x = [SELECT Subject FROM Case GROUP BY Subject]; }
  void m198() { Object x = [SELECT COUNT(Id) FROM Case GROUP BY Subject]; }
  void m199() { Object x = [SELECT Subject FROM Case]; }
}
// next class
public class Sb_Qb_Query_5C {
  void m0() { Object x = [SELECT COUNT(Subject) FROM Case]; }
  void m1() { Object x = [SELECT COUNT_DISTINCT(Subject) FROM Case]; }
  void m2() { Object x = [SELECT SUM(Subject) FROM Case]; }
  void m3() { Object x = [SELECT AVG(Subject) FROM Case]; }
  void m4() { Object x = [SELECT MIN(Subject) FROM Case]; }
  void m5() { Object x = [SELECT MAX(Subject) FROM Case]; }
  void m6() { Object x = [SELECT CALENDAR_YEAR(Subject) FROM Case]; }
  void m7() { Object x = [SELECT HOUR_IN_DAY(Subject) FROM Case]; }
  void m8() { Object x = [SELECT DAY_ONLY(Subject) FROM Case]; }
  void m9() { Object x = [SELECT toLabel(Subject) FROM Case]; }
  void m10() { Object x = [SELECT FORMAT(Subject) FROM Case]; }
  void m11() { Object x = [SELECT convertCurrency(Subject) FROM Case]; }
  void m12() { Object x = [SELECT CALENDAR_MONTH(Subject) FROM Case GROUP BY CALENDAR_MONTH(Subject)]; }
  void m13() { Object x = [SELECT Id FROM Case WHERE CALENDAR_MONTH(Subject) = 1]; }
  void m14() { Object x = [SELECT DAY_ONLY(Subject) FROM Case GROUP BY DAY_ONLY(Subject)]; }
  void m15() { Object x = [SELECT Id FROM Case WHERE DAY_ONLY(Subject) = 1]; }
  void m16() { Object x = [SELECT Subject FROM Case GROUP BY ROLLUP(Subject)]; }
  void m17() { Object x = [SELECT Id FROM Case ORDER BY CaseNumber]; }
  void m18() { Object x = [SELECT CaseNumber FROM Case GROUP BY CaseNumber]; }
  void m19() { Object x = [SELECT COUNT(Id) FROM Case GROUP BY CaseNumber]; }
  void m20() { Object x = [SELECT CaseNumber FROM Case]; }
  void m21() { Object x = [SELECT COUNT(CaseNumber) FROM Case]; }
  void m22() { Object x = [SELECT COUNT_DISTINCT(CaseNumber) FROM Case]; }
  void m23() { Object x = [SELECT SUM(CaseNumber) FROM Case]; }
  void m24() { Object x = [SELECT AVG(CaseNumber) FROM Case]; }
  void m25() { Object x = [SELECT MIN(CaseNumber) FROM Case]; }
  void m26() { Object x = [SELECT MAX(CaseNumber) FROM Case]; }
  void m27() { Object x = [SELECT CALENDAR_YEAR(CaseNumber) FROM Case]; }
  void m28() { Object x = [SELECT HOUR_IN_DAY(CaseNumber) FROM Case]; }
  void m29() { Object x = [SELECT DAY_ONLY(CaseNumber) FROM Case]; }
  void m30() { Object x = [SELECT toLabel(CaseNumber) FROM Case]; }
  void m31() { Object x = [SELECT FORMAT(CaseNumber) FROM Case]; }
  void m32() { Object x = [SELECT convertCurrency(CaseNumber) FROM Case]; }
  void m33() { Object x = [SELECT CALENDAR_MONTH(CaseNumber) FROM Case GROUP BY CALENDAR_MONTH(CaseNumber)]; }
  void m34() { Object x = [SELECT Id FROM Case WHERE CALENDAR_MONTH(CaseNumber) = 1]; }
  void m35() { Object x = [SELECT DAY_ONLY(CaseNumber) FROM Case GROUP BY DAY_ONLY(CaseNumber)]; }
  void m36() { Object x = [SELECT Id FROM Case WHERE DAY_ONLY(CaseNumber) = 1]; }
  void m37() { Object x = [SELECT Id FROM Case ORDER BY ClosedDate]; }
  void m38() { Object x = [SELECT ClosedDate FROM Case GROUP BY ClosedDate]; }
  void m39() { Object x = [SELECT ClosedDate FROM Case]; }
  void m40() { Object x = [SELECT COUNT(ClosedDate) FROM Case]; }
  void m41() { Object x = [SELECT COUNT_DISTINCT(ClosedDate) FROM Case]; }
  void m42() { Object x = [SELECT SUM(ClosedDate) FROM Case]; }
  void m43() { Object x = [SELECT AVG(ClosedDate) FROM Case]; }
  void m44() { Object x = [SELECT MIN(ClosedDate) FROM Case]; }
  void m45() { Object x = [SELECT MAX(ClosedDate) FROM Case]; }
  void m46() { Object x = [SELECT CALENDAR_YEAR(ClosedDate) FROM Case]; }
  void m47() { Object x = [SELECT toLabel(ClosedDate) FROM Case]; }
  void m48() { Object x = [SELECT FORMAT(ClosedDate) FROM Case]; }
  void m49() { Object x = [SELECT convertCurrency(ClosedDate) FROM Case]; }
  void m50() { Object x = [SELECT CALENDAR_MONTH(ClosedDate) FROM Case GROUP BY CALENDAR_MONTH(ClosedDate)]; }
  void m51() { Object x = [SELECT Id FROM Case WHERE CALENDAR_MONTH(ClosedDate) = 1]; }
  void m52() { Object x = [SELECT DAY_ONLY(ClosedDate) FROM Case GROUP BY DAY_ONLY(ClosedDate)]; }
  void m53() { Object x = [SELECT Id FROM Case WHERE DAY_ONLY(ClosedDate) = 1]; }
  void m54() { Object x = [SELECT Id FROM Case ORDER BY IsClosed]; }
  void m55() { Object x = [SELECT IsClosed FROM Case GROUP BY IsClosed]; }
  void m56() { Object x = [SELECT COUNT(Id) FROM Case GROUP BY IsClosed]; }
  void m57() { Object x = [SELECT IsClosed FROM Case]; }
  void m58() { Object x = [SELECT COUNT(IsClosed) FROM Case]; }
  void m59() { Object x = [SELECT COUNT_DISTINCT(IsClosed) FROM Case]; }
  void m60() { Object x = [SELECT SUM(IsClosed) FROM Case]; }
  void m61() { Object x = [SELECT AVG(IsClosed) FROM Case]; }
  void m62() { Object x = [SELECT MIN(IsClosed) FROM Case]; }
  void m63() { Object x = [SELECT MAX(IsClosed) FROM Case]; }
  void m64() { Object x = [SELECT CALENDAR_YEAR(IsClosed) FROM Case]; }
  void m65() { Object x = [SELECT HOUR_IN_DAY(IsClosed) FROM Case]; }
  void m66() { Object x = [SELECT DAY_ONLY(IsClosed) FROM Case]; }
  void m67() { Object x = [SELECT toLabel(IsClosed) FROM Case]; }
  void m68() { Object x = [SELECT FORMAT(IsClosed) FROM Case]; }
  void m69() { Object x = [SELECT convertCurrency(IsClosed) FROM Case]; }
  void m70() { Object x = [SELECT CALENDAR_MONTH(IsClosed) FROM Case GROUP BY CALENDAR_MONTH(IsClosed)]; }
  void m71() { Object x = [SELECT Id FROM Case WHERE CALENDAR_MONTH(IsClosed) = 1]; }
  void m72() { Object x = [SELECT DAY_ONLY(IsClosed) FROM Case GROUP BY DAY_ONLY(IsClosed)]; }
  void m73() { Object x = [SELECT Id FROM Case WHERE DAY_ONLY(IsClosed) = 1]; }
  void m74() { Object x = [SELECT IsClosed FROM Case GROUP BY ROLLUP(IsClosed)]; }
  void m75() { Object x = [SELECT COUNT(Id) FROM Case GROUP BY Id HAVING MAX(IsClosed) != null]; }
  void m76() { Object x = [SELECT Id FROM Case ORDER BY Status]; }
  void m77() { Object x = [SELECT Id FROM Case ORDER BY Status DESC NULLS LAST]; }
  void m78() { Object x = [SELECT Status FROM Case GROUP BY Status]; }
  void m79() { Object x = [SELECT Status FROM Case]; }
  void m80() { Object x = [SELECT COUNT(Status) FROM Case]; }
  void m81() { Object x = [SELECT COUNT_DISTINCT(Status) FROM Case]; }
  void m82() { Object x = [SELECT SUM(Status) FROM Case]; }
  void m83() { Object x = [SELECT AVG(Status) FROM Case]; }
  void m84() { Object x = [SELECT MIN(Status) FROM Case]; }
  void m85() { Object x = [SELECT MAX(Status) FROM Case]; }
  void m86() { Object x = [SELECT CALENDAR_YEAR(Status) FROM Case]; }
  void m87() { Object x = [SELECT HOUR_IN_DAY(Status) FROM Case]; }
  void m88() { Object x = [SELECT DAY_ONLY(Status) FROM Case]; }
  void m89() { Object x = [SELECT toLabel(Status) FROM Case]; }
  void m90() { Object x = [SELECT FORMAT(Status) FROM Case]; }
  void m91() { Object x = [SELECT convertCurrency(Status) FROM Case]; }
  void m92() { Object x = [SELECT CALENDAR_MONTH(Status) FROM Case GROUP BY CALENDAR_MONTH(Status)]; }
  void m93() { Object x = [SELECT Id FROM Case WHERE CALENDAR_MONTH(Status) = 1]; }
  void m94() { Object x = [SELECT DAY_ONLY(Status) FROM Case GROUP BY DAY_ONLY(Status)]; }
  void m95() { Object x = [SELECT Id FROM Case WHERE DAY_ONLY(Status) = 1]; }
  void m96() { Object x = [SELECT Status FROM Case GROUP BY ROLLUP(Status)]; }
  void m97() { Object x = [SELECT Id FROM Lead ORDER BY Description]; }
  void m98() { Object x = [SELECT Description FROM Lead GROUP BY Description]; }
  void m99() { Object x = [SELECT COUNT(Id) FROM Lead GROUP BY Description]; }
  void m100() { Object x = [SELECT Description FROM Lead]; }
  void m101() { Object x = [SELECT COUNT(Description) FROM Lead]; }
  void m102() { Object x = [SELECT COUNT_DISTINCT(Description) FROM Lead]; }
  void m103() { Object x = [SELECT SUM(Description) FROM Lead]; }
  void m104() { Object x = [SELECT AVG(Description) FROM Lead]; }
  void m105() { Object x = [SELECT MIN(Description) FROM Lead]; }
  void m106() { Object x = [SELECT MAX(Description) FROM Lead]; }
  void m107() { Object x = [SELECT CALENDAR_YEAR(Description) FROM Lead]; }
  void m108() { Object x = [SELECT HOUR_IN_DAY(Description) FROM Lead]; }
  void m109() { Object x = [SELECT DAY_ONLY(Description) FROM Lead]; }
  void m110() { Object x = [SELECT toLabel(Description) FROM Lead]; }
  void m111() { Object x = [SELECT FORMAT(Description) FROM Lead]; }
  void m112() { Object x = [SELECT convertCurrency(Description) FROM Lead]; }
  void m113() { Object x = [SELECT CALENDAR_MONTH(Description) FROM Lead GROUP BY CALENDAR_MONTH(Description)]; }
  void m114() { Object x = [SELECT Id FROM Lead WHERE CALENDAR_MONTH(Description) = 1]; }
  void m115() { Object x = [SELECT DAY_ONLY(Description) FROM Lead GROUP BY DAY_ONLY(Description)]; }
  void m116() { Object x = [SELECT Id FROM Lead WHERE DAY_ONLY(Description) = 1]; }
  void m117() { Object x = [SELECT COUNT(Id) FROM Lead GROUP BY Description HAVING Description != null]; }
  void m118() { Object x = [SELECT COUNT(Id) FROM Lead GROUP BY Id HAVING MAX(Description) != null]; }
  void m119() { Object x = [SELECT Id FROM Lead ORDER BY ConvertedDate]; }
  void m120() { Object x = [SELECT ConvertedDate FROM Lead GROUP BY ConvertedDate]; }
  void m121() { Object x = [SELECT ConvertedDate FROM Lead]; }
  void m122() { Object x = [SELECT COUNT(ConvertedDate) FROM Lead]; }
  void m123() { Object x = [SELECT COUNT_DISTINCT(ConvertedDate) FROM Lead]; }
  void m124() { Object x = [SELECT SUM(ConvertedDate) FROM Lead]; }
  void m125() { Object x = [SELECT AVG(ConvertedDate) FROM Lead]; }
  void m126() { Object x = [SELECT MIN(ConvertedDate) FROM Lead]; }
  void m127() { Object x = [SELECT MAX(ConvertedDate) FROM Lead]; }
  void m128() { Object x = [SELECT HOUR_IN_DAY(ConvertedDate) FROM Lead]; }
  void m129() { Object x = [SELECT DAY_ONLY(ConvertedDate) FROM Lead]; }
  void m130() { Object x = [SELECT toLabel(ConvertedDate) FROM Lead]; }
  void m131() { Object x = [SELECT FORMAT(ConvertedDate) FROM Lead]; }
  void m132() { Object x = [SELECT convertCurrency(ConvertedDate) FROM Lead]; }
  void m133() { Object x = [SELECT CALENDAR_MONTH(ConvertedDate) FROM Lead GROUP BY CALENDAR_MONTH(ConvertedDate)]; }
  void m134() { Object x = [SELECT DAY_ONLY(ConvertedDate) FROM Lead GROUP BY DAY_ONLY(ConvertedDate)]; }
  void m135() { Object x = [SELECT Id FROM Lead WHERE DAY_ONLY(ConvertedDate) = 1]; }
  void m136() { Object x = [SELECT COUNT(Id) FROM Lead GROUP BY Id HAVING MAX(ConvertedDate) != null]; }
  void m137() { Object x = [SELECT Id FROM Opportunity ORDER BY Amount]; }
  void m138() { Object x = [SELECT Amount FROM Opportunity GROUP BY Amount]; }
  void m139() { Object x = [SELECT COUNT(Id) FROM Opportunity GROUP BY Amount]; }
  void m140() { Object x = [SELECT Amount FROM Opportunity]; }
  void m141() { Object x = [SELECT COUNT(Amount) FROM Opportunity]; }
  void m142() { Object x = [SELECT COUNT_DISTINCT(Amount) FROM Opportunity]; }
  void m143() { Object x = [SELECT SUM(Amount) FROM Opportunity]; }
  void m144() { Object x = [SELECT AVG(Amount) FROM Opportunity]; }
  void m145() { Object x = [SELECT MIN(Amount) FROM Opportunity]; }
  void m146() { Object x = [SELECT MAX(Amount) FROM Opportunity]; }
  void m147() { Object x = [SELECT CALENDAR_YEAR(Amount) FROM Opportunity]; }
  void m148() { Object x = [SELECT HOUR_IN_DAY(Amount) FROM Opportunity]; }
  void m149() { Object x = [SELECT DAY_ONLY(Amount) FROM Opportunity]; }
  void m150() { Object x = [SELECT toLabel(Amount) FROM Opportunity]; }
  void m151() { Object x = [SELECT FORMAT(Amount) FROM Opportunity]; }
  void m152() { Object x = [SELECT convertCurrency(Amount) FROM Opportunity]; }
  void m153() { Object x = [SELECT CALENDAR_MONTH(Amount) FROM Opportunity GROUP BY CALENDAR_MONTH(Amount)]; }
  void m154() { Object x = [SELECT Id FROM Opportunity WHERE CALENDAR_MONTH(Amount) = 1]; }
  void m155() { Object x = [SELECT DAY_ONLY(Amount) FROM Opportunity GROUP BY DAY_ONLY(Amount)]; }
  void m156() { Object x = [SELECT Id FROM Opportunity WHERE DAY_ONLY(Amount) = 1]; }
  void m157() { Object x = [SELECT COUNT(Id) FROM Opportunity GROUP BY Id HAVING MAX(Amount) != null]; }
  void m158() { Object x = [SELECT CloseDate FROM Opportunity GROUP BY CloseDate]; }
  void m159() { Object x = [SELECT COUNT(CloseDate) FROM Opportunity]; }
  void m160() { Object x = [SELECT COUNT_DISTINCT(CloseDate) FROM Opportunity]; }
  void m161() { Object x = [SELECT SUM(CloseDate) FROM Opportunity]; }
  void m162() { Object x = [SELECT AVG(CloseDate) FROM Opportunity]; }
  void m163() { Object x = [SELECT MIN(CloseDate) FROM Opportunity]; }
  void m164() { Object x = [SELECT MAX(CloseDate) FROM Opportunity]; }
  void m165() { Object x = [SELECT HOUR_IN_DAY(CloseDate) FROM Opportunity]; }
  void m166() { Object x = [SELECT DAY_ONLY(CloseDate) FROM Opportunity]; }
  void m167() { Object x = [SELECT toLabel(CloseDate) FROM Opportunity]; }
  void m168() { Object x = [SELECT FORMAT(CloseDate) FROM Opportunity]; }
  void m169() { Object x = [SELECT convertCurrency(CloseDate) FROM Opportunity]; }
  void m170() { Object x = [SELECT CALENDAR_MONTH(CloseDate) FROM Opportunity GROUP BY CALENDAR_MONTH(CloseDate)]; }
  void m171() { Object x = [SELECT Id FROM Opportunity WHERE CALENDAR_MONTH(CloseDate) = 1]; }
  void m172() { Object x = [SELECT DAY_ONLY(CloseDate) FROM Opportunity GROUP BY DAY_ONLY(CloseDate)]; }
  void m173() { Object x = [SELECT Id FROM Opportunity WHERE DAY_ONLY(CloseDate) = 1]; }
  void m174() { Object x = [SELECT Probability FROM Opportunity GROUP BY Probability]; }
  void m175() { Object x = [SELECT COUNT(Probability) FROM Opportunity]; }
  void m176() { Object x = [SELECT COUNT_DISTINCT(Probability) FROM Opportunity]; }
  void m177() { Object x = [SELECT SUM(Probability) FROM Opportunity]; }
  void m178() { Object x = [SELECT AVG(Probability) FROM Opportunity]; }
  void m179() { Object x = [SELECT MIN(Probability) FROM Opportunity]; }
  void m180() { Object x = [SELECT MAX(Probability) FROM Opportunity]; }
  void m181() { Object x = [SELECT CALENDAR_YEAR(Probability) FROM Opportunity]; }
  void m182() { Object x = [SELECT HOUR_IN_DAY(Probability) FROM Opportunity]; }
  void m183() { Object x = [SELECT DAY_ONLY(Probability) FROM Opportunity]; }
  void m184() { Object x = [SELECT toLabel(Probability) FROM Opportunity]; }
  void m185() { Object x = [SELECT FORMAT(Probability) FROM Opportunity]; }
  void m186() { Object x = [SELECT convertCurrency(Probability) FROM Opportunity]; }
  void m187() { Object x = [SELECT CALENDAR_MONTH(Probability) FROM Opportunity GROUP BY CALENDAR_MONTH(Probability)]; }
  void m188() { Object x = [SELECT Id FROM Opportunity WHERE CALENDAR_MONTH(Probability) = 1]; }
  void m189() { Object x = [SELECT DAY_ONLY(Probability) FROM Opportunity GROUP BY DAY_ONLY(Probability)]; }
  void m190() { Object x = [SELECT Id FROM Opportunity WHERE DAY_ONLY(Probability) = 1]; }
  void m191() { Object x = [SELECT Id FROM BusinessHours ORDER BY MondayStartTime]; }
  void m192() { Object x = [SELECT MondayStartTime FROM BusinessHours GROUP BY MondayStartTime]; }
  void m193() { Object x = [SELECT COUNT(Id) FROM BusinessHours GROUP BY MondayStartTime]; }
  void m194() { Object x = [SELECT COUNT(MondayStartTime) FROM BusinessHours]; }
  void m195() { Object x = [SELECT COUNT_DISTINCT(MondayStartTime) FROM BusinessHours]; }
  void m196() { Object x = [SELECT SUM(MondayStartTime) FROM BusinessHours]; }
  void m197() { Object x = [SELECT AVG(MondayStartTime) FROM BusinessHours]; }
  void m198() { Object x = [SELECT MIN(MondayStartTime) FROM BusinessHours]; }
  void m199() { Object x = [SELECT MAX(MondayStartTime) FROM BusinessHours]; }
}
// next class
public class Sb_Qb_Query_6C {
  void m0() { Object x = [SELECT CALENDAR_YEAR(MondayStartTime) FROM BusinessHours]; }
  void m1() { Object x = [SELECT DAY_ONLY(MondayStartTime) FROM BusinessHours]; }
  void m2() { Object x = [SELECT toLabel(MondayStartTime) FROM BusinessHours]; }
  void m3() { Object x = [SELECT FORMAT(MondayStartTime) FROM BusinessHours]; }
  void m4() { Object x = [SELECT convertCurrency(MondayStartTime) FROM BusinessHours]; }
  void m5() { Object x = [SELECT CALENDAR_MONTH(MondayStartTime) FROM BusinessHours GROUP BY CALENDAR_MONTH(MondayStartTime)]; }
  void m6() { Object x = [SELECT Id FROM BusinessHours WHERE CALENDAR_MONTH(MondayStartTime) = 1]; }
  void m7() { Object x = [SELECT Id FROM BusinessHours WHERE DAY_ONLY(MondayStartTime) = 1]; }
  void m8() { Object x = [SELECT COUNT(Id) FROM BusinessHours GROUP BY Id HAVING MAX(MondayStartTime) != null]; }
  void m9() { Object x = [SELECT Id FROM Document ORDER BY Body]; }
  void m10() { Object x = [SELECT Body FROM Document GROUP BY Body]; }
  void m11() { Object x = [SELECT COUNT(Id) FROM Document GROUP BY Body]; }
  void m12() { Object x = [SELECT Body FROM Document]; }
  void m13() { Object x = [SELECT COUNT(Body) FROM Document]; }
  void m14() { Object x = [SELECT COUNT_DISTINCT(Body) FROM Document]; }
  void m15() { Object x = [SELECT SUM(Body) FROM Document]; }
  void m16() { Object x = [SELECT AVG(Body) FROM Document]; }
  void m17() { Object x = [SELECT MIN(Body) FROM Document]; }
  void m18() { Object x = [SELECT MAX(Body) FROM Document]; }
  void m19() { Object x = [SELECT CALENDAR_YEAR(Body) FROM Document]; }
  void m20() { Object x = [SELECT HOUR_IN_DAY(Body) FROM Document]; }
  void m21() { Object x = [SELECT DAY_ONLY(Body) FROM Document]; }
  void m22() { Object x = [SELECT toLabel(Body) FROM Document]; }
  void m23() { Object x = [SELECT FORMAT(Body) FROM Document]; }
  void m24() { Object x = [SELECT convertCurrency(Body) FROM Document]; }
  void m25() { Object x = [SELECT CALENDAR_MONTH(Body) FROM Document GROUP BY CALENDAR_MONTH(Body)]; }
  void m26() { Object x = [SELECT Id FROM Document WHERE CALENDAR_MONTH(Body) = 1]; }
  void m27() { Object x = [SELECT DAY_ONLY(Body) FROM Document GROUP BY DAY_ONLY(Body)]; }
  void m28() { Object x = [SELECT Id FROM Document WHERE DAY_ONLY(Body) = 1]; }
  void m29() { Object x = [SELECT COUNT(Id) FROM Document GROUP BY Body HAVING Body != null]; }
  void m30() { Object x = [SELECT COUNT(Id) FROM Document GROUP BY Id HAVING MAX(Body) != null]; }
  void m31() { Object x = [SELECT Id FROM Lead ORDER BY NumberOfEmployees]; }
  void m32() { Object x = [SELECT NumberOfEmployees FROM Lead GROUP BY NumberOfEmployees]; }
  void m33() { Object x = [SELECT COUNT(Id) FROM Lead GROUP BY NumberOfEmployees]; }
  void m34() { Object x = [SELECT NumberOfEmployees FROM Lead]; }
  void m35() { Object x = [SELECT COUNT(NumberOfEmployees) FROM Lead]; }
  void m36() { Object x = [SELECT COUNT_DISTINCT(NumberOfEmployees) FROM Lead]; }
  void m37() { Object x = [SELECT SUM(NumberOfEmployees) FROM Lead]; }
  void m38() { Object x = [SELECT AVG(NumberOfEmployees) FROM Lead]; }
  void m39() { Object x = [SELECT MIN(NumberOfEmployees) FROM Lead]; }
  void m40() { Object x = [SELECT MAX(NumberOfEmployees) FROM Lead]; }
  void m41() { Object x = [SELECT CALENDAR_YEAR(NumberOfEmployees) FROM Lead]; }
  void m42() { Object x = [SELECT HOUR_IN_DAY(NumberOfEmployees) FROM Lead]; }
  void m43() { Object x = [SELECT DAY_ONLY(NumberOfEmployees) FROM Lead]; }
  void m44() { Object x = [SELECT toLabel(NumberOfEmployees) FROM Lead]; }
  void m45() { Object x = [SELECT FORMAT(NumberOfEmployees) FROM Lead]; }
  void m46() { Object x = [SELECT convertCurrency(NumberOfEmployees) FROM Lead]; }
  void m47() { Object x = [SELECT CALENDAR_MONTH(NumberOfEmployees) FROM Lead GROUP BY CALENDAR_MONTH(NumberOfEmployees)]; }
  void m48() { Object x = [SELECT Id FROM Lead WHERE CALENDAR_MONTH(NumberOfEmployees) = 1]; }
  void m49() { Object x = [SELECT DAY_ONLY(NumberOfEmployees) FROM Lead GROUP BY DAY_ONLY(NumberOfEmployees)]; }
  void m50() { Object x = [SELECT Id FROM Lead WHERE DAY_ONLY(NumberOfEmployees) = 1]; }
  void m51() { Object x = [SELECT Id FROM Lead ORDER BY Address]; }
  void m52() { Object x = [SELECT Id FROM Lead ORDER BY Address DESC NULLS LAST]; }
  void m53() { Object x = [SELECT Address FROM Lead GROUP BY Address]; }
  void m54() { Object x = [SELECT Address FROM Lead]; }
  void m55() { Object x = [SELECT COUNT(Address) FROM Lead]; }
  void m56() { Object x = [SELECT COUNT_DISTINCT(Address) FROM Lead]; }
  void m57() { Object x = [SELECT SUM(Address) FROM Lead]; }
  void m58() { Object x = [SELECT AVG(Address) FROM Lead]; }
  void m59() { Object x = [SELECT MIN(Address) FROM Lead]; }
  void m60() { Object x = [SELECT MAX(Address) FROM Lead]; }
  void m61() { Object x = [SELECT CALENDAR_YEAR(Address) FROM Lead]; }
  void m62() { Object x = [SELECT HOUR_IN_DAY(Address) FROM Lead]; }
  void m63() { Object x = [SELECT DAY_ONLY(Address) FROM Lead]; }
  void m64() { Object x = [SELECT toLabel(Address) FROM Lead]; }
  void m65() { Object x = [SELECT FORMAT(Address) FROM Lead]; }
  void m66() { Object x = [SELECT convertCurrency(Address) FROM Lead]; }
  void m67() { Object x = [SELECT CALENDAR_MONTH(Address) FROM Lead GROUP BY CALENDAR_MONTH(Address)]; }
  void m68() { Object x = [SELECT Id FROM Lead WHERE CALENDAR_MONTH(Address) = 1]; }
  void m69() { Object x = [SELECT DAY_ONLY(Address) FROM Lead GROUP BY DAY_ONLY(Address)]; }
  void m70() { Object x = [SELECT Id FROM Lead WHERE DAY_ONLY(Address) = 1]; }
  void m71() { Object x = [SELECT Address FROM Lead GROUP BY ROLLUP(Address)]; }
  void m72() { Object x = [SELECT COUNT(Id) FROM Lead GROUP BY Address HAVING Address != null]; }
  void m73() { Object x = [SELECT COUNT(Id) FROM Lead GROUP BY Id HAVING MAX(Address) != null]; }
  void m74() { Object x = [SELECT Nope FROM Case]; }
  void m75() { Object x = [SELECT Id, Nope__c FROM Case]; }
  void m76() { Object x = [SELECT Id FROM Nope]; }
  void m77() { Object x = [SELECT Id FROM Nope__c]; }
  void m78() { Object x = [SELECT Nope__r.Name FROM Case]; }
  void m79() { Object x = [SELECT Nope.Name FROM Case]; }
  void m80() { Object x = [SELECT Account.Nope FROM Case]; }
  void m81() { Object x = [SELECT Owner.Nope FROM Case]; }
  void m82() { Object x = [SELECT Id FROM Case WHERE Nope = 1]; }
  void m83() { Object x = [SELECT Id FROM Case WHERE Nope.Name = 'a']; }
  void m84() { Object x = [SELECT Id FROM Case ORDER BY Nope]; }
  void m85() { Object x = [SELECT Id FROM Case GROUP BY Nope]; }
  void m86() { Object x = [SELECT COUNT(Nope) FROM Case]; }
  void m87() { Object x = [SELECT MAX(Nope) FROM Case]; }
  void m88() { Object x = [SELECT COUNT(Id) FROM Case GROUP BY Id HAVING COUNT(Nope) > 1]; }
  void m89() { Object x = [SELECT Id, (SELECT Id FROM CaseComments) FROM Case]; }
  void m90() { Object x = [SELECT Id, (SELECT Nope FROM CaseComments) FROM Case]; }
  void m91() { Object x = [SELECT Id, (SELECT Id FROM Nopes) FROM Case]; }
  void m92() { Object x = [SELECT Id, (SELECT Id FROM Case) FROM Case]; }
  void m93() { Object x = [SELECT Id, (SELECT Id FROM CaseComments WHERE Nope = 1) FROM Case]; }
  void m94() { Object x = [SELECT Id, (SELECT Id FROM CaseComments ORDER BY Nope) FROM Case]; }
  void m95() { Object x = [SELECT Id, (SELECT Id, (SELECT Id FROM Nopes) FROM CaseComments) FROM Case]; }
  void m96() { Object x = [SELECT Id FROM Case WHERE Id IN (SELECT Id FROM Case)]; }
  void m97() { Object x = [SELECT Id FROM Case WHERE Id IN (SELECT Nope FROM Case)]; }
  void m98() { Object x = [SELECT Id FROM Case WHERE Id IN (SELECT Id FROM Nope)]; }
  void m99() { Object x = [SELECT Id FROM Case WHERE Id NOT IN (SELECT OwnerId FROM Case)]; }
  void m100() { Object x = [SELECT Id, Id FROM Case]; }
  void m101() { Object x = [SELECT Id a FROM Case]; }
  void m102() { Object x = [SELECT COUNT(Id) a, COUNT(OwnerId) a FROM Case]; }
  void m103() { Object x = [SELECT OwnerId o, COUNT(Id) FROM Case GROUP BY OwnerId]; }
  void m104() { Object x = [SELECT OwnerId, COUNT(Id) FROM Case]; }
  void m105() { Object x = [SELECT Id, COUNT(Id) FROM Case GROUP BY OwnerId]; }
  void m106() { Object x = [SELECT CreatedById FROM Case GROUP BY OwnerId]; }
  void m107() { Object x = [SELECT COUNT(Id) FROM Case LIMIT 1]; }
  void m108() { Object x = [SELECT COUNT() FROM Case LIMIT 1]; }
  void m109() { Object x = [SELECT COUNT() FROM Case ORDER BY Id]; }
  void m110() { Object x = [SELECT COUNT() FROM Case GROUP BY OwnerId]; }
  void m111() { Object x = [SELECT COUNT(Id) FROM Case ORDER BY Id]; }
  void m112() { Object x = [SELECT COUNT(Id) FROM Case GROUP BY OwnerId ORDER BY COUNT(Id)]; }
  void m113() { Object x = [SELECT Id FROM Case ORDER BY COUNT(Id)]; }
  void m114() { Object x = [SELECT Id FROM Case WHERE COUNT(Id) > 1]; }
  void m115() { Object x = [SELECT COUNT(Id) FROM Case GROUP BY OwnerId HAVING CreatedDate = TODAY]; }
  void m116() { Object x = [SELECT COUNT(Id) FROM Case GROUP BY OwnerId, CreatedById, Id, LastModifiedById]; }
  void m117() { Object x = [SELECT COUNT(Id), GROUPING(OwnerId) FROM Case GROUP BY ROLLUP(OwnerId)]; }
  void m118() { Object x = [SELECT GROUPING(OwnerId) FROM Case GROUP BY OwnerId]; }
  void m119() { Object x = [SELECT COUNT(Id) FROM Case FOR UPDATE]; }
  void m120() { Object x = [SELECT Id FROM Case ORDER BY Id FOR UPDATE]; }
  void m121() { Object x = [SELECT Id FROM Case FOR UPDATE]; }
  void m122() { Object x = [SELECT Id FROM Case LIMIT 1 FOR UPDATE]; }
  void m123() { Object x = [SELECT Id FROM Case FOR VIEW]; }
  void m124() { Object x = [SELECT Id FROM Case FOR REFERENCE]; }
  void m125() { Object x = [SELECT Id FROM Case WHERE Id != null WITH USER_MODE FOR UPDATE]; }
  void m126() { Object x = [SELECT Id FROM Case WITH USER_MODE]; }
  void m127() { Object x = [SELECT Id FROM Case WITH SYSTEM_MODE]; }
  void m128() { Object x = [SELECT Id FROM Case WITH SECURITY_ENFORCED]; }
  void m129() { Object x = [SELECT FIELDS(ALL) FROM Case]; }
  void m130() { Object x = [SELECT FIELDS(STANDARD) FROM Case]; }
  void m131() { Object x = [SELECT FIELDS(STANDARD), Id FROM Case]; }
  void m132() { Object x = [SELECT Id FROM Case ALL ROWS]; }
  void m133() { Object x = [SELECT Id FROM Case WHERE IsDeleted = true ALL ROWS]; }
  void m134() { Object x = [SELECT Id FROM Case LIMIT 1 ALL ROWS]; }
  void m135() { Object x = [SELECT Id FROM Case USING SCOPE Mine]; }
  void m136() { Object x = [SELECT Id FROM Case OFFSET 2001]; }
  void m137() { Object x = [SELECT Id FROM Case LIMIT 0]; }
  void m138() { Object x = [SELECT TYPEOF Who WHEN Contact THEN Id WHEN Lead THEN Name END FROM Event]; }
  void m139() { Object x = [SELECT TYPEOF Who WHEN Contact THEN Nope END FROM Event]; }
  void m140() { Object x = [SELECT TYPEOF Who WHEN Nope THEN Id END FROM Event]; }
  void m141() { Object x = [SELECT TYPEOF Who WHEN Contact THEN Id ELSE Nope END FROM Event]; }
  void m142() { Object x = [SELECT TYPEOF Nope WHEN Contact THEN Id END FROM Event]; }
  void m143() { Object x = [SELECT TYPEOF Owner WHEN User THEN Id END FROM Case]; }
  void m144() { Object x = [SELECT TYPEOF Who WHEN User THEN Id END FROM Event]; }
  void m145() { Object x = [SELECT Who.Name FROM Event]; }
  void m146() { Object x = [SELECT Who.Type, Who.Nope FROM Event]; }
  void m147() { Object x = [SELECT Id FROM Event WHERE Who.Type = 'Contact']; }
  void m148() { Object x = [SELECT Account.Name FROM Case]; }
  void m149() { Object x = [SELECT Owner.Profile.Name FROM Case]; }
  void m150() { Object x = [SELECT Owner.Profile.CreatedBy.Profile.CreatedBy.Profile.Name FROM Case]; }
  void m151() { Object x = [SELECT Id FROM Case WHERE Owner.Nope = 'a']; }
  void m152() { Object x = [SELECT Id FROM Case ORDER BY Owner.Nope]; }
  void m153() { Object x = [SELECT Owner.Name FROM Case GROUP BY Owner.Name]; }
  void m154() { Object x = [SELECT Case.Id FROM Case]; }
  void m155() { Object x = [SELECT x.Id FROM Case x]; }
  void m156(Case p0) { Object x = [SELECT Id FROM Case WHERE Id = :p0.Id]; }
  void m157(Case p0) { Object x = [SELECT Id FROM Case WHERE Id = :p0.Nope]; }
  void m158() { Object x = [SELECT Id FROM Case WHERE Id = :nope]; }
  void m159() { Object x = [SELECT Id FROM Case WHERE Name = :('a' + 1)]; }
  void m160() { Object x = [SELECT Id FROM Case WHERE CreatedDate = :System.today()]; }
  void m161() { Object x = [SELECT Id FROM Case WHERE Id = :UserInfo.getUserId()]; }
  void m162(String p0) { Object x = [SELECT Id FROM Case LIMIT :p0]; }
  void m163(String p0) { Object x = [SELECT Id FROM Case OFFSET :p0]; }
  void m164(String p0) { Object x = [SELECT Id FROM Case WHERE Id IN (:p0, :p0)]; }
  void m165(Integer p0) { Object x = [SELECT Id FROM Case LIMIT :p0]; }
  void m166(Integer p0) { Object x = [SELECT Id FROM Case OFFSET :p0]; }
  void m167() { Case x = [SELECT Id FROM Case]; }
  void m168(Case p0) { p0 = [SELECT Id FROM Case]; }
  void m169() { for (Case x : [SELECT Id FROM Case]) {} }
  void m170() { Lead x = [SELECT Id FROM Case]; }
  void m171() { for (Lead x : [SELECT Id FROM Case]) {} }
  void m172() { SObject x = [SELECT Id FROM Case]; }
  void m173() { for (SObject x : [SELECT Id FROM Case]) {} }
  void m174() { AggregateResult x = [SELECT Id FROM Case]; }
  void m175() { Integer x = [SELECT Id FROM Case]; }
  void m176() { Long x = [SELECT Id FROM Case]; }
  void m177() { Decimal x = [SELECT Id FROM Case]; }
  void m178() { Double x = [SELECT Id FROM Case]; }
  void m179() { String x = [SELECT Id FROM Case]; }
  void m180() { Id x = [SELECT Id FROM Case]; }
  void m181() { Boolean x = [SELECT Id FROM Case]; }
  void m182() { List<Case> x = [SELECT Id FROM Case]; }
  void m183() { for (List<Case> x : [SELECT Id FROM Case]) {} }
  void m184() { List<Lead> x = [SELECT Id FROM Case]; }
  void m185() { List<SObject> x = [SELECT Id FROM Case]; }
  void m186() { for (List<SObject> x : [SELECT Id FROM Case]) {} }
  void m187() { List<AggregateResult> x = [SELECT Id FROM Case]; }
  void m188() { List<Object> x = [SELECT Id FROM Case]; }
  void m189() { List<Integer> x = [SELECT Id FROM Case]; }
  void m190() { List<String> x = [SELECT Id FROM Case]; }
  void m191() { List<Id> x = [SELECT Id FROM Case]; }
  void m192() { Set<Case> x = [SELECT Id FROM Case]; }
  void m193() { Map<Id, Case> x = [SELECT Id FROM Case]; }
  void m194() { Case[] x = [SELECT Id FROM Case]; }
  void m195() { for (Case[] x : [SELECT Id FROM Case]) {} }
  void m196() { Iterable<Case> x = [SELECT Id FROM Case]; }
  void m197() { List<List<SObject>> x = [SELECT Id FROM Case]; }
  void m198() { List<List<Case>> x = [SELECT Id FROM Case]; }
  void m199() { Version x = [SELECT Id FROM Case]; }
}
// next class
public class Sb_Qb_Query_7C {
  void m0() { List<Version> x = [SELECT Id FROM Case]; }
  void m1() { Iterator<Case> x = [SELECT Id FROM Case]; }
  void m2() { Case x = [SELECT COUNT() FROM Case]; }
  void m3() { for (Case x : [SELECT COUNT() FROM Case]) {} }
  void m4() { Lead x = [SELECT COUNT() FROM Case]; }
  void m5() { SObject x = [SELECT COUNT() FROM Case]; }
  void m6() { AggregateResult x = [SELECT COUNT() FROM Case]; }
  void m7() { Object x = [SELECT COUNT() FROM Case]; }
  void m8(Object p0) { p0 = [SELECT COUNT() FROM Case]; }
  void m9() { Integer x = [SELECT COUNT() FROM Case]; }
  void m10() { Long x = [SELECT COUNT() FROM Case]; }
  void m11() { Decimal x = [SELECT COUNT() FROM Case]; }
  void m12() { Double x = [SELECT COUNT() FROM Case]; }
  void m13() { String x = [SELECT COUNT() FROM Case]; }
  void m14() { Id x = [SELECT COUNT() FROM Case]; }
  void m15() { Boolean x = [SELECT COUNT() FROM Case]; }
  void m16() { List<Case> x = [SELECT COUNT() FROM Case]; }
  void m17() { List<Lead> x = [SELECT COUNT() FROM Case]; }
  void m18() { List<SObject> x = [SELECT COUNT() FROM Case]; }
  void m19() { List<AggregateResult> x = [SELECT COUNT() FROM Case]; }
  void m20() { List<Object> x = [SELECT COUNT() FROM Case]; }
  void m21() { List<Integer> x = [SELECT COUNT() FROM Case]; }
  void m22() { List<String> x = [SELECT COUNT() FROM Case]; }
  void m23() { List<Id> x = [SELECT COUNT() FROM Case]; }
  void m24() { Set<Case> x = [SELECT COUNT() FROM Case]; }
  void m25() { Map<Id, Case> x = [SELECT COUNT() FROM Case]; }
  void m26() { Iterable<Case> x = [SELECT COUNT() FROM Case]; }
  void m27() { List<List<SObject>> x = [SELECT COUNT() FROM Case]; }
  void m28() { List<List<Case>> x = [SELECT COUNT() FROM Case]; }
  void m29() { Version x = [SELECT COUNT() FROM Case]; }
  void m30() { List<Version> x = [SELECT COUNT() FROM Case]; }
  void m31() { Iterator<Case> x = [SELECT COUNT() FROM Case]; }
  void m32() { Case x = [SELECT COUNT(Id) FROM Case]; }
  void m33() { Lead x = [SELECT COUNT(Id) FROM Case]; }
  void m34() { SObject x = [SELECT COUNT(Id) FROM Case]; }
  void m35(SObject p0) { p0 = [SELECT COUNT(Id) FROM Case]; }
  void m36() { for (SObject x : [SELECT COUNT(Id) FROM Case]) {} }
  void m37() { AggregateResult x = [SELECT COUNT(Id) FROM Case]; }
  void m38() { for (AggregateResult x : [SELECT COUNT(Id) FROM Case]) {} }
  void m39() { Integer x = [SELECT COUNT(Id) FROM Case]; }
  void m40() { Long x = [SELECT COUNT(Id) FROM Case]; }
  void m41() { Decimal x = [SELECT COUNT(Id) FROM Case]; }
  void m42() { Double x = [SELECT COUNT(Id) FROM Case]; }
  void m43() { String x = [SELECT COUNT(Id) FROM Case]; }
  void m44() { Id x = [SELECT COUNT(Id) FROM Case]; }
  void m45() { Boolean x = [SELECT COUNT(Id) FROM Case]; }
  void m46() { List<Case> x = [SELECT COUNT(Id) FROM Case]; }
  void m47() { List<Lead> x = [SELECT COUNT(Id) FROM Case]; }
  void m48() { List<SObject> x = [SELECT COUNT(Id) FROM Case]; }
  void m49() { for (List<SObject> x : [SELECT COUNT(Id) FROM Case]) {} }
  void m50() { List<AggregateResult> x = [SELECT COUNT(Id) FROM Case]; }
  void m51() { for (List<AggregateResult> x : [SELECT COUNT(Id) FROM Case]) {} }
  void m52() { List<Object> x = [SELECT COUNT(Id) FROM Case]; }
  void m53() { List<Integer> x = [SELECT COUNT(Id) FROM Case]; }
  void m54() { List<String> x = [SELECT COUNT(Id) FROM Case]; }
  void m55() { List<Id> x = [SELECT COUNT(Id) FROM Case]; }
  void m56() { Set<Case> x = [SELECT COUNT(Id) FROM Case]; }
  void m57() { Map<Id, Case> x = [SELECT COUNT(Id) FROM Case]; }
  void m58() { Iterable<Case> x = [SELECT COUNT(Id) FROM Case]; }
  void m59() { List<List<SObject>> x = [SELECT COUNT(Id) FROM Case]; }
  void m60() { List<List<Case>> x = [SELECT COUNT(Id) FROM Case]; }
  void m61() { Version x = [SELECT COUNT(Id) FROM Case]; }
  void m62() { List<Version> x = [SELECT COUNT(Id) FROM Case]; }
  void m63() { Iterator<Case> x = [SELECT COUNT(Id) FROM Case]; }
  void m64() { SObject x = [SELECT OwnerId, COUNT(Id) FROM Case GROUP BY OwnerId]; }
  void m65(SObject p0) { p0 = [SELECT OwnerId, COUNT(Id) FROM Case GROUP BY OwnerId]; }
  void m66() { for (SObject x : [SELECT OwnerId, COUNT(Id) FROM Case GROUP BY OwnerId]) {} }
  void m67() { AggregateResult x = [SELECT OwnerId, COUNT(Id) FROM Case GROUP BY OwnerId]; }
  void m68() { for (AggregateResult x : [SELECT OwnerId, COUNT(Id) FROM Case GROUP BY OwnerId]) {} }
  void m69() { Object x = [SELECT OwnerId, COUNT(Id) FROM Case GROUP BY OwnerId]; }
  void m70() { List<SObject> x = [SELECT OwnerId, COUNT(Id) FROM Case GROUP BY OwnerId]; }
  void m71() { for (List<SObject> x : [SELECT OwnerId, COUNT(Id) FROM Case GROUP BY OwnerId]) {} }
  void m72() { List<AggregateResult> x = [SELECT OwnerId, COUNT(Id) FROM Case GROUP BY OwnerId]; }
  void m73() { for (List<AggregateResult> x : [SELECT OwnerId, COUNT(Id) FROM Case GROUP BY OwnerId]) {} }
  void m74() { List<Object> x = [SELECT OwnerId, COUNT(Id) FROM Case GROUP BY OwnerId]; }
  void m75() { SObject x = [SELECT OwnerId FROM Case GROUP BY OwnerId]; }
  void m76(SObject p0) { p0 = [SELECT OwnerId FROM Case GROUP BY OwnerId]; }
  void m77() { for (SObject x : [SELECT OwnerId FROM Case GROUP BY OwnerId]) {} }
  void m78() { AggregateResult x = [SELECT OwnerId FROM Case GROUP BY OwnerId]; }
  void m79() { for (AggregateResult x : [SELECT OwnerId FROM Case GROUP BY OwnerId]) {} }
  void m80() { Object x = [SELECT OwnerId FROM Case GROUP BY OwnerId]; }
  void m81() { List<SObject> x = [SELECT OwnerId FROM Case GROUP BY OwnerId]; }
  void m82() { for (List<SObject> x : [SELECT OwnerId FROM Case GROUP BY OwnerId]) {} }
  void m83() { List<AggregateResult> x = [SELECT OwnerId FROM Case GROUP BY OwnerId]; }
  void m84() { List<Object> x = [SELECT OwnerId FROM Case GROUP BY OwnerId]; }
  void m85() { SObject x = [SELECT MAX(CreatedDate) d FROM Case]; }
  void m86(SObject p0) { p0 = [SELECT MAX(CreatedDate) d FROM Case]; }
  void m87() { for (SObject x : [SELECT MAX(CreatedDate) d FROM Case]) {} }
  void m88() { AggregateResult x = [SELECT MAX(CreatedDate) d FROM Case]; }
  void m89() { for (AggregateResult x : [SELECT MAX(CreatedDate) d FROM Case]) {} }
  void m90() { Object x = [SELECT MAX(CreatedDate) d FROM Case]; }
  void m91() { List<SObject> x = [SELECT MAX(CreatedDate) d FROM Case]; }
  void m92() { for (List<SObject> x : [SELECT MAX(CreatedDate) d FROM Case]) {} }
  void m93() { List<AggregateResult> x = [SELECT MAX(CreatedDate) d FROM Case]; }
  void m94() { for (List<AggregateResult> x : [SELECT MAX(CreatedDate) d FROM Case]) {} }
  void m95() { List<Object> x = [SELECT MAX(CreatedDate) d FROM Case]; }
  void m96() { Case x = [SELECT Id FROM Case LIMIT 1]; }
  void m97(Case p0) { p0 = [SELECT Id FROM Case LIMIT 1]; }
  void m98() { for (Case x : [SELECT Id FROM Case LIMIT 1]) {} }
  void m99() { SObject x = [SELECT Id FROM Case LIMIT 1]; }
  void m100() { for (SObject x : [SELECT Id FROM Case LIMIT 1]) {} }
  void m101() { Object x = [SELECT Id FROM Case LIMIT 1]; }
  void m102() { List<Case> x = [SELECT Id FROM Case LIMIT 1]; }
  void m103() { for (List<Case> x : [SELECT Id FROM Case LIMIT 1]) {} }
  void m104() { List<SObject> x = [SELECT Id FROM Case LIMIT 1]; }
  void m105() { for (List<SObject> x : [SELECT Id FROM Case LIMIT 1]) {} }
  void m106() { List<Object> x = [SELECT Id FROM Case LIMIT 1]; }
  void m107() { Case[] x = [SELECT Id FROM Case LIMIT 1]; }
  void m108() { for (Case[] x : [SELECT Id FROM Case LIMIT 1]) {} }
  void m109() { Iterable<Case> x = [SELECT Id FROM Case LIMIT 1]; }
  void m110() { Case x = [SELECT Id, Owner.Name FROM Case]; }
  void m111(Case p0) { p0 = [SELECT Id, Owner.Name FROM Case]; }
  void m112() { for (Case x : [SELECT Id, Owner.Name FROM Case]) {} }
  void m113() { SObject x = [SELECT Id, Owner.Name FROM Case]; }
  void m114() { for (SObject x : [SELECT Id, Owner.Name FROM Case]) {} }
  void m115() { Object x = [SELECT Id, Owner.Name FROM Case]; }
  void m116() { List<Case> x = [SELECT Id, Owner.Name FROM Case]; }
  void m117() { for (List<Case> x : [SELECT Id, Owner.Name FROM Case]) {} }
  void m118() { List<SObject> x = [SELECT Id, Owner.Name FROM Case]; }
  void m119() { for (List<SObject> x : [SELECT Id, Owner.Name FROM Case]) {} }
  void m120() { List<Object> x = [SELECT Id, Owner.Name FROM Case]; }
  void m121() { Case[] x = [SELECT Id, Owner.Name FROM Case]; }
  void m122() { for (Case[] x : [SELECT Id, Owner.Name FROM Case]) {} }
  void m123() { Iterable<Case> x = [SELECT Id, Owner.Name FROM Case]; }
  void m124() { Case x = [FIND 'abc' RETURNING Case]; }
  void m125() { for (Case x : [FIND 'abc' RETURNING Case]) {} }
  void m126() { Lead x = [FIND 'abc' RETURNING Case]; }
  void m127() { for (Lead x : [FIND 'abc' RETURNING Case]) {} }
  void m128() { SObject x = [FIND 'abc' RETURNING Case]; }
  void m129() { for (SObject x : [FIND 'abc' RETURNING Case]) {} }
  void m130() { AggregateResult x = [FIND 'abc' RETURNING Case]; }
  void m131() { for (AggregateResult x : [FIND 'abc' RETURNING Case]) {} }
  void m132() { Object x = [FIND 'abc' RETURNING Case]; }
  void m133(Object p0) { p0 = [FIND 'abc' RETURNING Case]; }
  void m134() { for (Object x : [FIND 'abc' RETURNING Case]) {} }
  void m135() { Integer x = [FIND 'abc' RETURNING Case]; }
  void m136() { for (Integer x : [FIND 'abc' RETURNING Case]) {} }
  void m137() { Long x = [FIND 'abc' RETURNING Case]; }
  void m138() { for (Long x : [FIND 'abc' RETURNING Case]) {} }
  void m139() { Decimal x = [FIND 'abc' RETURNING Case]; }
  void m140() { for (Decimal x : [FIND 'abc' RETURNING Case]) {} }
  void m141() { Double x = [FIND 'abc' RETURNING Case]; }
  void m142() { for (Double x : [FIND 'abc' RETURNING Case]) {} }
  void m143() { String x = [FIND 'abc' RETURNING Case]; }
  void m144() { for (String x : [FIND 'abc' RETURNING Case]) {} }
  void m145() { Id x = [FIND 'abc' RETURNING Case]; }
  void m146() { for (Id x : [FIND 'abc' RETURNING Case]) {} }
  void m147() { Boolean x = [FIND 'abc' RETURNING Case]; }
  void m148() { for (Boolean x : [FIND 'abc' RETURNING Case]) {} }
  void m149() { List<Case> x = [FIND 'abc' RETURNING Case]; }
  void m150() { for (List<Case> x : [FIND 'abc' RETURNING Case]) {} }
  void m151() { List<Lead> x = [FIND 'abc' RETURNING Case]; }
  void m152() { List<SObject> x = [FIND 'abc' RETURNING Case]; }
  void m153() { for (List<SObject> x : [FIND 'abc' RETURNING Case]) {} }
  void m154() { List<AggregateResult> x = [FIND 'abc' RETURNING Case]; }
  void m155() { for (List<AggregateResult> x : [FIND 'abc' RETURNING Case]) {} }
  void m156() { List<Object> x = [FIND 'abc' RETURNING Case]; }
  void m157() { for (List<Object> x : [FIND 'abc' RETURNING Case]) {} }
  void m158() { List<Integer> x = [FIND 'abc' RETURNING Case]; }
  void m159() { for (List<Integer> x : [FIND 'abc' RETURNING Case]) {} }
  void m160() { List<String> x = [FIND 'abc' RETURNING Case]; }
  void m161() { for (List<String> x : [FIND 'abc' RETURNING Case]) {} }
  void m162() { List<Id> x = [FIND 'abc' RETURNING Case]; }
  void m163() { for (List<Id> x : [FIND 'abc' RETURNING Case]) {} }
  void m164() { Set<Case> x = [FIND 'abc' RETURNING Case]; }
  void m165() { for (Set<Case> x : [FIND 'abc' RETURNING Case]) {} }
  void m166() { Map<Id, Case> x = [FIND 'abc' RETURNING Case]; }
  void m167() { for (Map<Id, Case> x : [FIND 'abc' RETURNING Case]) {} }
  void m168() { for (Case[] x : [FIND 'abc' RETURNING Case]) {} }
  void m169() { Iterable<Case> x = [FIND 'abc' RETURNING Case]; }
  void m170() { for (Iterable<Case> x : [FIND 'abc' RETURNING Case]) {} }
  void m171() { List<List<SObject>> x = [FIND 'abc' RETURNING Case]; }
  void m172() { for (List<List<SObject>> x : [FIND 'abc' RETURNING Case]) {} }
  void m173() { List<List<Case>> x = [FIND 'abc' RETURNING Case]; }
  void m174() { for (List<List<Case>> x : [FIND 'abc' RETURNING Case]) {} }
  void m175() { Version x = [FIND 'abc' RETURNING Case]; }
  void m176() { for (Version x : [FIND 'abc' RETURNING Case]) {} }
  void m177() { List<Version> x = [FIND 'abc' RETURNING Case]; }
  void m178() { for (List<Version> x : [FIND 'abc' RETURNING Case]) {} }
  void m179() { Iterator<Case> x = [FIND 'abc' RETURNING Case]; }
  void m180() { for (Iterator<Case> x : [FIND 'abc' RETURNING Case]) {} }
  void m181(Case p0) { for (Case x : p0) {} }
  void m182(SObject p0) { for (Case x : p0) {} }
  void m183(List<Case> p0) { for (Case x : p0) {} }
  void m184(List<SObject> p0) { for (Case x : p0) {} }
  void m185(List<Object> p0) { for (Case x : p0) {} }
  void m186(Map<Id, Case> p0) { for (Case x : p0) {} }
  void m187(String p0) { for (Case x : p0) {} }
  void m188(Iterator<Case> p0) { for (Case x : p0) {} }
  void m189(Object p0) { for (Case x : p0) {} }
  void m190(List<AggregateResult> p0) { for (Case x : p0) {} }
  void m191(List<List<Case>> p0) { for (Case x : p0) {} }
  void m192(List<Case> p0) { for (Lead x : p0) {} }
  void m193(List<SObject> p0) { for (Lead x : p0) {} }
  void m194(List<Object> p0) { for (Lead x : p0) {} }
  void m195(List<AggregateResult> p0) { for (Lead x : p0) {} }
  void m196(List<List<Case>> p0) { for (Lead x : p0) {} }
  void m197(List<Case> p0) { for (SObject x : p0) {} }
  void m198(List<Object> p0) { for (SObject x : p0) {} }
  void m199(List<List<Case>> p0) { for (SObject x : p0) {} }
}
// next class
public class Sb_Qb_Query_8C {
  void m0(List<Case> p0) { for (AggregateResult x : p0) {} }
  void m1(List<SObject> p0) { for (AggregateResult x : p0) {} }
  void m2(List<Object> p0) { for (AggregateResult x : p0) {} }
  void m3(List<AggregateResult> p0) { for (AggregateResult x : p0) {} }
  void m4(List<List<Case>> p0) { for (AggregateResult x : p0) {} }
  void m5(List<Case> p0) { for (Object x : p0) {} }
  void m6(List<Case> p0) { for (Integer x : p0) {} }
  void m7(List<SObject> p0) { for (Integer x : p0) {} }
  void m8(List<Object> p0) { for (Integer x : p0) {} }
  void m9(List<AggregateResult> p0) { for (Integer x : p0) {} }
  void m10(List<List<Case>> p0) { for (Integer x : p0) {} }
  void m11(List<Case> p0) { for (Long x : p0) {} }
  void m12(List<SObject> p0) { for (Long x : p0) {} }
  void m13(List<Object> p0) { for (Long x : p0) {} }
  void m14(List<AggregateResult> p0) { for (Long x : p0) {} }
  void m15(List<List<Case>> p0) { for (Long x : p0) {} }
  void m16(List<Case> p0) { for (Decimal x : p0) {} }
  void m17(List<SObject> p0) { for (Decimal x : p0) {} }
  void m18(List<Object> p0) { for (Decimal x : p0) {} }
  void m19(List<AggregateResult> p0) { for (Decimal x : p0) {} }
  void m20(List<List<Case>> p0) { for (Decimal x : p0) {} }
  void m21(List<Case> p0) { for (Double x : p0) {} }
  void m22(List<SObject> p0) { for (Double x : p0) {} }
  void m23(List<Object> p0) { for (Double x : p0) {} }
  void m24(List<AggregateResult> p0) { for (Double x : p0) {} }
  void m25(List<List<Case>> p0) { for (Double x : p0) {} }
  void m26(List<Case> p0) { for (String x : p0) {} }
  void m27(List<SObject> p0) { for (String x : p0) {} }
  void m28(List<Object> p0) { for (String x : p0) {} }
  void m29(List<AggregateResult> p0) { for (String x : p0) {} }
  void m30(List<List<Case>> p0) { for (String x : p0) {} }
  void m31(List<Case> p0) { for (Id x : p0) {} }
  void m32(List<SObject> p0) { for (Id x : p0) {} }
  void m33(List<Object> p0) { for (Id x : p0) {} }
  void m34(List<AggregateResult> p0) { for (Id x : p0) {} }
  void m35(List<List<Case>> p0) { for (Id x : p0) {} }
  void m36(List<Case> p0) { for (Boolean x : p0) {} }
  void m37(List<SObject> p0) { for (Boolean x : p0) {} }
  void m38(List<Object> p0) { for (Boolean x : p0) {} }
  void m39(List<AggregateResult> p0) { for (Boolean x : p0) {} }
  void m40(List<List<Case>> p0) { for (Boolean x : p0) {} }
  void m41(List<Case> p0) { for (List<Case> x : p0) {} }
  void m42(List<SObject> p0) { for (List<Case> x : p0) {} }
  void m43(List<Object> p0) { for (List<Case> x : p0) {} }
  void m44(List<AggregateResult> p0) { for (List<Case> x : p0) {} }
  void m45(List<List<Case>> p0) { for (List<Case> x : p0) {} }
  void m46(List<Case> p0) { for (List<Lead> x : p0) {} }
  void m47(List<SObject> p0) { for (List<Lead> x : p0) {} }
  void m48(List<Object> p0) { for (List<Lead> x : p0) {} }
  void m49(List<AggregateResult> p0) { for (List<Lead> x : p0) {} }
  void m50(List<List<Case>> p0) { for (List<Lead> x : p0) {} }
  void m51(List<Case> p0) { for (List<SObject> x : p0) {} }
  void m52(List<SObject> p0) { for (List<SObject> x : p0) {} }
  void m53(List<Object> p0) { for (List<SObject> x : p0) {} }
  void m54(List<AggregateResult> p0) { for (List<SObject> x : p0) {} }
  void m55(List<List<Case>> p0) { for (List<SObject> x : p0) {} }
  void m56(List<Case> p0) { for (List<AggregateResult> x : p0) {} }
  void m57(List<SObject> p0) { for (List<AggregateResult> x : p0) {} }
  void m58(List<Object> p0) { for (List<AggregateResult> x : p0) {} }
  void m59(List<AggregateResult> p0) { for (List<AggregateResult> x : p0) {} }
  void m60(List<List<Case>> p0) { for (List<AggregateResult> x : p0) {} }
  void m61(List<Case> p0) { for (List<Object> x : p0) {} }
  void m62(List<SObject> p0) { for (List<Object> x : p0) {} }
  void m63(List<Object> p0) { for (List<Object> x : p0) {} }
  void m64(List<AggregateResult> p0) { for (List<Object> x : p0) {} }
  void m65(List<List<Case>> p0) { for (List<Object> x : p0) {} }
  void m66(List<Case> p0) { for (List<Integer> x : p0) {} }
  void m67(List<SObject> p0) { for (List<Integer> x : p0) {} }
  void m68(List<Object> p0) { for (List<Integer> x : p0) {} }
  void m69(List<AggregateResult> p0) { for (List<Integer> x : p0) {} }
  void m70(List<List<Case>> p0) { for (List<Integer> x : p0) {} }
  void m71(List<Case> p0) { for (List<String> x : p0) {} }
  void m72(List<SObject> p0) { for (List<String> x : p0) {} }
  void m73(List<Object> p0) { for (List<String> x : p0) {} }
  void m74(List<AggregateResult> p0) { for (List<String> x : p0) {} }
  void m75(List<List<Case>> p0) { for (List<String> x : p0) {} }
  void m76(List<Case> p0) { for (List<Id> x : p0) {} }
  void m77(List<SObject> p0) { for (List<Id> x : p0) {} }
  void m78(List<Object> p0) { for (List<Id> x : p0) {} }
  void m79(List<AggregateResult> p0) { for (List<Id> x : p0) {} }
  void m80(List<List<Case>> p0) { for (List<Id> x : p0) {} }
  void m81(List<Case> p0) { for (Set<Case> x : p0) {} }
  void m82(List<SObject> p0) { for (Set<Case> x : p0) {} }
  void m83(List<Object> p0) { for (Set<Case> x : p0) {} }
  void m84(List<AggregateResult> p0) { for (Set<Case> x : p0) {} }
  void m85(List<List<Case>> p0) { for (Set<Case> x : p0) {} }
  void m86(List<Case> p0) { for (Map<Id, Case> x : p0) {} }
  void m87(List<SObject> p0) { for (Map<Id, Case> x : p0) {} }
  void m88(List<Object> p0) { for (Map<Id, Case> x : p0) {} }
  void m89(List<AggregateResult> p0) { for (Map<Id, Case> x : p0) {} }
  void m90(List<List<Case>> p0) { for (Map<Id, Case> x : p0) {} }
  void m91(List<List<Case>> p0) { for (Case[] x : p0) {} }
  void m92(List<Case> p0) { for (Iterable<Case> x : p0) {} }
  void m93(List<SObject> p0) { for (Iterable<Case> x : p0) {} }
  void m94(List<Object> p0) { for (Iterable<Case> x : p0) {} }
  void m95(List<AggregateResult> p0) { for (Iterable<Case> x : p0) {} }
  void m96(List<List<Case>> p0) { for (Iterable<Case> x : p0) {} }
  void m97(List<Case> p0) { for (List<List<SObject>> x : p0) {} }
  void m98(List<SObject> p0) { for (List<List<SObject>> x : p0) {} }
  void m99(List<Object> p0) { for (List<List<SObject>> x : p0) {} }
  void m100(List<AggregateResult> p0) { for (List<List<SObject>> x : p0) {} }
  void m101(List<List<Case>> p0) { for (List<List<SObject>> x : p0) {} }
  void m102(List<Case> p0) { for (List<List<Case>> x : p0) {} }
  void m103(List<SObject> p0) { for (List<List<Case>> x : p0) {} }
  void m104(List<Object> p0) { for (List<List<Case>> x : p0) {} }
  void m105(List<AggregateResult> p0) { for (List<List<Case>> x : p0) {} }
  void m106(List<List<Case>> p0) { for (List<List<Case>> x : p0) {} }
  void m107(List<Case> p0) { for (Version x : p0) {} }
  void m108(List<SObject> p0) { for (Version x : p0) {} }
  void m109(List<Object> p0) { for (Version x : p0) {} }
  void m110(List<AggregateResult> p0) { for (Version x : p0) {} }
  void m111(List<List<Case>> p0) { for (Version x : p0) {} }
  void m112(List<Case> p0) { for (List<Version> x : p0) {} }
  void m113(List<SObject> p0) { for (List<Version> x : p0) {} }
  void m114(List<Object> p0) { for (List<Version> x : p0) {} }
  void m115(List<AggregateResult> p0) { for (List<Version> x : p0) {} }
  void m116(List<List<Case>> p0) { for (List<Version> x : p0) {} }
  void m117(List<Case> p0) { for (Iterator<Case> x : p0) {} }
  void m118(List<SObject> p0) { for (Iterator<Case> x : p0) {} }
  void m119(List<Object> p0) { for (Iterator<Case> x : p0) {} }
  void m120(List<AggregateResult> p0) { for (Iterator<Case> x : p0) {} }
  void m121(List<List<Case>> p0) { for (Iterator<Case> x : p0) {} }
  void m122() { Object x = [FIND 'abc']; }
  void m123() { Object x = [FIND 'abc' RETURNING Case(Id, Name), Lead]; }
  void m124() { Object x = [FIND 'abc' RETURNING Nope]; }
  void m125() { Object x = [FIND 'abc' RETURNING Case(Nope)]; }
  void m126() { Object x = [FIND 'abc' RETURNING Case(Id WHERE Nope = 1)]; }
  void m127() { Object x = [FIND 'abc' RETURNING Case(Id ORDER BY Nope)]; }
  void m128() { Object x = [FIND 'abc' RETURNING Case(Id LIMIT 1 OFFSET 1)]; }
  void m129() { List<List<SObject>> x = [FIND 'abc' RETURNING Case(Id LIMIT 1 OFFSET 1)]; }
  void m130() { Object x = [FIND 'abc' RETURNING Case(Id WHERE CreatedDate = 1)]; }
  void m131() { Object x = [FIND 'abc' RETURNING Case(Id WHERE CreatedDate = TODAY)]; }
  void m132() { Object x = [FIND 'abc' RETURNING Case(Id ORDER BY Description)]; }
  void m133() { Object x = [FIND 'abc' RETURNING Case(Id), Case(Id)]; }
  void m134() { List<List<SObject>> x = [FIND 'abc' RETURNING Case(Id), Case(Id)]; }
  void m135() { Object x = [FIND 'abc' IN NAME FIELDS RETURNING Case]; }
  void m136() { List<List<SObject>> x = [FIND 'abc' IN NAME FIELDS RETURNING Case]; }
  void m137() { Object x = [FIND 'abc' RETURNING Case LIMIT 1]; }
  void m138() { List<List<SObject>> x = [FIND 'abc' RETURNING Case LIMIT 1]; }
  void m139() { Object x = [FIND 'abc' RETURNING Case(Id) WITH USER_MODE]; }
  void m140() { Object x = [FIND 'abc' RETURNING Case(Id) WITH SYSTEM_MODE]; }
  void m141() { Object x = [FIND 'abc' RETURNING Event]; }
  void m142() { List<List<SObject>> x = [FIND 'abc' RETURNING Event]; }
  void m143() { Object x = [FIND 'abc' RETURNING Case(Owner.Name)]; }
  void m144() { List<List<SObject>> x = [FIND 'abc' RETURNING Case(Owner.Name)]; }
  void m145() { Object x = [FIND 'abc' RETURNING Case(Owner.Nope)]; }
  void m146(String p0) { Object x = [FIND 'abc' RETURNING Case LIMIT :p0]; }
  void m147(String p0) { Object x = [FIND 'abc' RETURNING Case(Id WHERE Name = :p0)]; }
  void m148(Integer p0) { Object x = [FIND :p0 RETURNING Case]; }
  void m149(Integer p0) { Object x = [FIND 'abc' RETURNING Case(Id LIMIT :p0)]; }
  void m150(Integer p0) { Object x = [FIND 'abc' RETURNING Case LIMIT :p0]; }
  void m151(List<SObject> p0) { Object x = [FIND 'abc' RETURNING Case(Id WHERE Id IN :p0)]; }
}
