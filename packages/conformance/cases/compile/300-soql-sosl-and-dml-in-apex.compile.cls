public class Sb_Qa_Query_0C {
  void m0(Account p0) { insert p0; }
  void m1(Set<Account> p0) { insert p0; }
  void m2(Map<Id, Account> p0) { insert p0; }
  void m3(List<Object> p0) { insert p0; }
  void m4(Id p0) { insert p0; }
  void m5(String p0) { insert p0; }
  void m6(Object p0) { insert p0; }
  void m7(Integer p0) { insert p0; }
  void m8(Version p0) { insert p0; }
  void m9(AggregateResult p0) { insert p0; }
  void m10(List<AggregateResult> p0) { insert p0; }
  void m11() { insert null; }
  void m12() { insert new Account(); }
  void m13() { insert new List<Account>(); }
  void m14() { insert [SELECT Id FROM Account LIMIT 1]; }
  void m15() { insert (Account) null; }
  void m16() { insert new Map<Id, Account>().values(); }
  void m17(Account p0) { insert as user p0; }
  void m18() { insert as user new Account(); }
  void m19() { insert as user new List<Account>(); }
  void m20() { insert as user [SELECT Id FROM Account LIMIT 1]; }
  void m21() { insert as user (Account) null; }
  void m22() { insert as user new Map<Id, Account>().values(); }
  void m23(Account p0) { insert as system p0; }
  void m24() { insert as system new Account(); }
  void m25() { insert as system new List<Account>(); }
  void m26() { insert as system [SELECT Id FROM Account LIMIT 1]; }
  void m27() { insert as system (Account) null; }
  void m28() { insert as system new Map<Id, Account>().values(); }
  void m29(Account p0) { update p0; }
  void m30(AggregateResult p0) { update p0; }
  void m31(List<AggregateResult> p0) { update p0; }
  void m32() { update new Account(); }
  void m33() { update new List<Account>(); }
  void m34() { update [SELECT Id FROM Account LIMIT 1]; }
  void m35() { update (Account) null; }
  void m36() { update new Map<Id, Account>().values(); }
  void m37(Account p0) { update as user p0; }
  void m38() { update as user new Account(); }
  void m39() { update as user new List<Account>(); }
  void m40() { update as user [SELECT Id FROM Account LIMIT 1]; }
  void m41() { update as user (Account) null; }
  void m42() { update as user new Map<Id, Account>().values(); }
  void m43(Account p0) { update as system p0; }
  void m44() { update as system new Account(); }
  void m45() { update as system new List<Account>(); }
  void m46() { update as system [SELECT Id FROM Account LIMIT 1]; }
  void m47() { update as system (Account) null; }
  void m48() { update as system new Map<Id, Account>().values(); }
  void m49(Account p0) { upsert p0; }
  void m50() { upsert new Account(); }
  void m51() { upsert new List<Account>(); }
  void m52() { upsert [SELECT Id FROM Account LIMIT 1]; }
  void m53() { upsert [SELECT COUNT(Id) FROM Account]; }
  void m54() { upsert (Account) null; }
  void m55() { upsert new Map<Id, Account>().values(); }
  void m56(Account p0) { upsert as user p0; }
  void m57() { upsert as user new Account(); }
  void m58() { upsert as user new List<Account>(); }
  void m59() { upsert as user [SELECT Id FROM Account LIMIT 1]; }
  void m60() { upsert as user [SELECT COUNT(Id) FROM Account]; }
  void m61() { upsert as user (Account) null; }
  void m62() { upsert as user new Map<Id, Account>().values(); }
  void m63(Account p0) { upsert as system p0; }
  void m64() { upsert as system new Account(); }
  void m65() { upsert as system new List<Account>(); }
  void m66() { upsert as system [SELECT Id FROM Account LIMIT 1]; }
  void m67() { upsert as system [SELECT COUNT(Id) FROM Account]; }
  void m68() { upsert as system (Account) null; }
  void m69() { upsert as system new Map<Id, Account>().values(); }
  void m70(Account p0) { delete p0; }
  void m71(AggregateResult p0) { delete p0; }
  void m72(List<AggregateResult> p0) { delete p0; }
  void m73() { delete new Account(); }
  void m74() { delete new List<Account>(); }
  void m75() { delete [SELECT Id FROM Account LIMIT 1]; }
  void m76() { delete (Account) null; }
  void m77() { delete new Map<Id, Account>().values(); }
  void m78(Account p0) { delete as user p0; }
  void m79() { delete as user new Account(); }
  void m80() { delete as user new List<Account>(); }
  void m81() { delete as user [SELECT Id FROM Account LIMIT 1]; }
  void m82() { delete as user (Account) null; }
  void m83() { delete as user new Map<Id, Account>().values(); }
  void m84(Account p0) { delete as system p0; }
  void m85() { delete as system new Account(); }
  void m86() { delete as system new List<Account>(); }
  void m87() { delete as system [SELECT Id FROM Account LIMIT 1]; }
  void m88() { delete as system (Account) null; }
  void m89() { delete as system new Map<Id, Account>().values(); }
  void m90(Account p0) { undelete p0; }
  void m91(AggregateResult p0) { undelete p0; }
  void m92(List<AggregateResult> p0) { undelete p0; }
  void m93() { undelete new Account(); }
  void m94() { undelete new List<Account>(); }
  void m95() { undelete [SELECT Id FROM Account LIMIT 1]; }
  void m96() { undelete (Account) null; }
  void m97() { undelete new Map<Id, Account>().values(); }
  void m98(Account p0) { undelete as user p0; }
  void m99() { undelete as user new Account(); }
  void m100() { undelete as user new List<Account>(); }
  void m101() { undelete as user [SELECT Id FROM Account LIMIT 1]; }
  void m102() { undelete as user (Account) null; }
  void m103() { undelete as user new Map<Id, Account>().values(); }
  void m104(Account p0) { undelete as system p0; }
  void m105() { undelete as system new Account(); }
  void m106() { undelete as system new List<Account>(); }
  void m107() { undelete as system [SELECT Id FROM Account LIMIT 1]; }
  void m108() { undelete as system (Account) null; }
  void m109() { undelete as system new Map<Id, Account>().values(); }
  void m110(Account p0) { upsert p0 Account.Id; }
  void m111(SObject p0) { upsert p0 Account.Id; }
  void m112(Account p0) { upsert p0 Account.Name; }
  void m113(Contact p0) { upsert p0 Contact.Email; }
  void m114(Account p0) { upsert as user p0 Account.Id; }
  void m115(Account p0) { upsert p0 Id; }
  void m116(User p0) { upsert p0; }
  void m117(List<User> p0) { upsert p0; }
  void m118(User p0) { delete p0; }
  void m119(List<User> p0) { delete p0; }
  void m120(User p0) { undelete p0; }
  void m121(List<User> p0) { undelete p0; }
  void m122(Profile p0) { insert p0; }
  void m123(List<Profile> p0) { insert p0; }
  void m124(Profile p0) { update p0; }
  void m125(List<Profile> p0) { update p0; }
  void m126(Profile p0) { upsert p0; }
  void m127(List<Profile> p0) { upsert p0; }
  void m128(Profile p0) { delete p0; }
  void m129(List<Profile> p0) { delete p0; }
  void m130(Profile p0) { undelete p0; }
  void m131(List<Profile> p0) { undelete p0; }
  void m132(AccountHistory p0) { update p0; }
  void m133(List<AccountHistory> p0) { update p0; }
  void m134(AccountHistory p0) { delete p0; }
  void m135(List<AccountHistory> p0) { delete p0; }
  void m136(AccountHistory p0) { undelete p0; }
  void m137(List<AccountHistory> p0) { undelete p0; }
  void m138(OpportunityStage p0) { insert p0; }
  void m139(List<OpportunityStage> p0) { insert p0; }
  void m140(OpportunityStage p0) { update p0; }
  void m141(List<OpportunityStage> p0) { update p0; }
  void m142(OpportunityStage p0) { upsert p0; }
  void m143(List<OpportunityStage> p0) { upsert p0; }
  void m144(OpportunityStage p0) { delete p0; }
  void m145(List<OpportunityStage> p0) { delete p0; }
  void m146(OpportunityStage p0) { undelete p0; }
  void m147(List<OpportunityStage> p0) { undelete p0; }
  void m148(RecordType p0) { insert p0; }
  void m149(List<RecordType> p0) { insert p0; }
  void m150(RecordType p0) { update p0; }
  void m151(List<RecordType> p0) { update p0; }
  void m152(RecordType p0) { upsert p0; }
  void m153(List<RecordType> p0) { upsert p0; }
  void m154(RecordType p0) { delete p0; }
  void m155(List<RecordType> p0) { delete p0; }
  void m156(RecordType p0) { undelete p0; }
  void m157(List<RecordType> p0) { undelete p0; }
  void m158(Account p0, Account p1) { merge p0 p1; }
  void m159(Account p0, Contact p1) { merge p0 p1; }
  void m160(Opportunity p0, Account p1) { merge p0 p1; }
  void m161(SObject p0, Account p1) { merge p0 p1; }
  void m162(List<Account> p0, Account p1) { merge p0 p1; }
  void m163(Id p0, Account p1) { merge p0 p1; }
  void m164(Object p0, Account p1) { merge p0 p1; }
  void m165(Account p0) { merge p0 null; }
  void m166(Account p0) { merge p0 new Account(); }
  void m167(Account p0) { merge p0 [SELECT Id FROM Account LIMIT 1]; }
  void m168(Account p0, Account p1) { merge as user p0 p1; }
  void m169(Account p0) { merge as user p0 null; }
  void m170(Account p0) { merge as user p0 new Account(); }
  void m171(Account p0) { merge as user p0 [SELECT Id FROM Account LIMIT 1]; }
  void m172(Account p0, Account p1) { merge as system p0 p1; }
  void m173(Account p0) { merge as system p0 null; }
  void m174(Account p0) { merge as system p0 new Account(); }
  void m175(Account p0) { merge as system p0 [SELECT Id FROM Account LIMIT 1]; }
  void m176(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m177(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id IN :p0]; }
  void m178(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id LIKE :p0]; }
  void m179(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id < :p0]; }
  void m180(Integer p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m181(Long p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m182(Decimal p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m183(Boolean p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m184(Date p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m185(Datetime p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m186(Time p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m187(Blob p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m188(Object p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m189(Account p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m190(Contact p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m191(SObject p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m192(List<String> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id IN :p0]; }
  void m193(Map<Id, Account> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id = :p0]; }
  void m194(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = :p0]; }
  void m195(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId LIKE :p0]; }
  void m196(List<Account> p0) { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = :p0]; }
  void m197(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m198(Integer p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m199(Long p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
}
// next class
public class Sb_Qa_Query_1C {
  void m0(Decimal p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m1(Boolean p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m2(Date p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m3(Datetime p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m4(Time p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m5(Blob p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m6(Object p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m7(Account p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m8(Contact p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m9(SObject p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m10(Map<Id, Account> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name = :p0]; }
  void m11(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Description = :p0]; }
  void m12(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Description IN :p0]; }
  void m13(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Description LIKE :p0]; }
  void m14(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Description < :p0]; }
  void m15(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m16(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue LIKE :p0]; }
  void m17(Integer p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m18(Boolean p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m19(Date p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m20(Datetime p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m21(Time p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m22(Id p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m23(Blob p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m24(Object p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m25(Account p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m26(Contact p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m27(SObject p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m28(Map<Id, Account> p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = :p0]; }
  void m29(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m30(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees LIKE :p0]; }
  void m31(Integer p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m32(Long p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m33(Decimal p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m34(Boolean p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m35(Date p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m36(Datetime p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m37(Time p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m38(Id p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m39(Blob p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m40(Object p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m41(Account p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m42(Contact p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m43(SObject p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m44(Map<Id, Account> p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = :p0]; }
  void m45(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m46(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate LIKE :p0]; }
  void m47(Integer p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m48(Long p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m49(Decimal p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m50(Boolean p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m51(Date p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m52(Time p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m53(Id p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m54(Blob p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m55(Object p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m56(Account p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m57(Contact p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m58(SObject p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m59(Map<Id, Account> p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = :p0]; }
  void m60(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m61(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted LIKE :p0]; }
  void m62(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < :p0]; }
  void m63(Integer p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m64(Long p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m65(Decimal p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m66(Boolean p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m67(Date p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m68(Datetime p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m69(Time p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m70(Id p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m71(Blob p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m72(Object p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m73(Account p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m74(Contact p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m75(SObject p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m76(Map<Id, Account> p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = :p0]; }
  void m77(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Industry = :p0]; }
  void m78(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Website = :p0]; }
  void m79(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude LIKE :p0]; }
  void m80(Integer p0) { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude = :p0]; }
  void m81(String p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m82(String p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate LIKE :p0]; }
  void m83(Integer p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m84(Long p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m85(Decimal p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m86(Boolean p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m87(Date p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m88(Datetime p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m89(Time p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m90(Id p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m91(Blob p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m92(Object p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m93(Account p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m94(Contact p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m95(SObject p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m96(Map<Id, Account> p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = :p0]; }
  void m97(String p0) { List<SObject> x = [SELECT Id FROM Contact WHERE Email = :p0]; }
  void m98(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = :p0]; }
  void m99(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN :p0]; }
  void m100(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress LIKE :p0]; }
  void m101(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < :p0]; }
  void m102(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Phone = :p0]; }
  void m103(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id != :p0]; }
  void m104(List<String> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id NOT IN :p0]; }
  void m105(List<Contact> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id NOT IN :p0]; }
  void m106(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id NOT IN :p0]; }
  void m107(List<List<Id>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id NOT IN :p0]; }
  void m108(List<Set<Id>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id NOT IN :p0]; }
  void m109(List<Set<String>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id NOT IN :p0]; }
  void m110(List<List<Integer>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id NOT IN :p0]; }
  void m111(List<List<Account>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id NOT IN :p0]; }
  void m112(List<List<Date>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Id NOT IN :p0]; }
  void m113(List<Contact> p0) { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId NOT IN :p0]; }
  void m114(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name NOT IN :p0]; }
  void m115(List<List<Id>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name NOT IN :p0]; }
  void m116(List<Set<Id>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name NOT IN :p0]; }
  void m117(List<Set<String>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name NOT IN :p0]; }
  void m118(List<List<Integer>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name NOT IN :p0]; }
  void m119(List<List<Account>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name NOT IN :p0]; }
  void m120(List<List<Date>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Name NOT IN :p0]; }
  void m121(String p0) { List<SObject> x = [SELECT Id FROM Account WHERE Description != :p0]; }
  void m122(List<String> p0) { List<SObject> x = [SELECT Id FROM Account WHERE Description NOT IN :p0]; }
  void m123(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue NOT IN :p0]; }
  void m124(List<List<Id>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue NOT IN :p0]; }
  void m125(List<Set<Id>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue NOT IN :p0]; }
  void m126(List<Set<String>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue NOT IN :p0]; }
  void m127(List<List<Integer>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue NOT IN :p0]; }
  void m128(List<List<Account>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue NOT IN :p0]; }
  void m129(List<List<Date>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue NOT IN :p0]; }
  void m130(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees NOT IN :p0]; }
  void m131(List<List<Id>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees NOT IN :p0]; }
  void m132(List<Set<Id>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees NOT IN :p0]; }
  void m133(List<Set<String>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees NOT IN :p0]; }
  void m134(List<List<Integer>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees NOT IN :p0]; }
  void m135(List<List<Account>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees NOT IN :p0]; }
  void m136(List<List<Date>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees NOT IN :p0]; }
  void m137(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate NOT IN :p0]; }
  void m138(List<List<Id>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate NOT IN :p0]; }
  void m139(List<Set<Id>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate NOT IN :p0]; }
  void m140(List<Set<String>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate NOT IN :p0]; }
  void m141(List<List<Integer>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate NOT IN :p0]; }
  void m142(List<List<Account>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate NOT IN :p0]; }
  void m143(List<List<Date>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate NOT IN :p0]; }
  void m144(List<List<String>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted NOT IN :p0]; }
  void m145(List<List<Id>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted NOT IN :p0]; }
  void m146(List<Set<Id>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted NOT IN :p0]; }
  void m147(List<Set<String>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted NOT IN :p0]; }
  void m148(List<List<Integer>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted NOT IN :p0]; }
  void m149(List<List<Account>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted NOT IN :p0]; }
  void m150(List<List<Date>> p0) { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted NOT IN :p0]; }
  void m151() { List<SObject> x = [SELECT Id FROM Account WHERE Id = 'abc']; }
  void m152() { List<SObject> x = [SELECT Id FROM Account WHERE Id < 'abc']; }
  void m153() { List<SObject> x = [SELECT Id FROM Account WHERE Id IN ('abc')]; }
  void m154() { List<SObject> x = [SELECT Id FROM Account WHERE Id = 1]; }
  void m155() { List<SObject> x = [SELECT Id FROM Account WHERE Id < 1]; }
  void m156() { List<SObject> x = [SELECT Id FROM Account WHERE Id IN (1)]; }
  void m157() { List<SObject> x = [SELECT Id FROM Account WHERE Id = 1.5]; }
  void m158() { List<SObject> x = [SELECT Id FROM Account WHERE Id < 1.5]; }
  void m159() { List<SObject> x = [SELECT Id FROM Account WHERE Id IN (1.5)]; }
  void m160() { List<SObject> x = [SELECT Id FROM Account WHERE Id = true]; }
  void m161() { List<SObject> x = [SELECT Id FROM Account WHERE Id < true]; }
  void m162() { List<SObject> x = [SELECT Id FROM Account WHERE Id IN (true)]; }
  void m163() { List<SObject> x = [SELECT Id FROM Account WHERE Id < null]; }
  void m164() { List<SObject> x = [SELECT Id FROM Account WHERE Id = 2020-01-01]; }
  void m165() { List<SObject> x = [SELECT Id FROM Account WHERE Id < 2020-01-01]; }
  void m166() { List<SObject> x = [SELECT Id FROM Account WHERE Id IN (2020-01-01)]; }
  void m167() { List<SObject> x = [SELECT Id FROM Account WHERE Id = 2020-01-01T00:00:00Z]; }
  void m168() { List<SObject> x = [SELECT Id FROM Account WHERE Id < 2020-01-01T00:00:00Z]; }
  void m169() { List<SObject> x = [SELECT Id FROM Account WHERE Id IN (2020-01-01T00:00:00Z)]; }
  void m170() { List<SObject> x = [SELECT Id FROM Account WHERE Id = 12:00:00.000Z]; }
  void m171() { List<SObject> x = [SELECT Id FROM Account WHERE Id < 12:00:00.000Z]; }
  void m172() { List<SObject> x = [SELECT Id FROM Account WHERE Id IN (12:00:00.000Z)]; }
  void m173() { List<SObject> x = [SELECT Id FROM Account WHERE Id = TODAY]; }
  void m174() { List<SObject> x = [SELECT Id FROM Account WHERE Id < TODAY]; }
  void m175() { List<SObject> x = [SELECT Id FROM Account WHERE Id IN (TODAY)]; }
  void m176() { List<SObject> x = [SELECT Id FROM Account WHERE Id = LAST_N_DAYS:3]; }
  void m177() { List<SObject> x = [SELECT Id FROM Account WHERE Id < LAST_N_DAYS:3]; }
  void m178() { List<SObject> x = [SELECT Id FROM Account WHERE Id IN (LAST_N_DAYS:3)]; }
  void m179() { List<SObject> x = [SELECT Id FROM Account WHERE Id = THIS_MONTH]; }
  void m180() { List<SObject> x = [SELECT Id FROM Account WHERE Id < THIS_MONTH]; }
  void m181() { List<SObject> x = [SELECT Id FROM Account WHERE Id IN (THIS_MONTH)]; }
  void m182() { List<SObject> x = [SELECT Id FROM Account WHERE Id LIKE 'a%']; }
  void m183() { List<SObject> x = [SELECT Id FROM Account WHERE Id INCLUDES ('a')]; }
  void m184() { List<SObject> x = [SELECT Id FROM Account WHERE Id EXCLUDES ('a;b')]; }
  void m185() { List<SObject> x = [SELECT Id FROM Account WHERE Id = 'a' AND Id = 1]; }
  void m186() { List<SObject> x = [SELECT Id FROM Account WHERE NOT Id = null]; }
  void m187() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = 'abc']; }
  void m188() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId < 'abc']; }
  void m189() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId IN ('abc')]; }
  void m190() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = 1]; }
  void m191() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId < 1]; }
  void m192() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId IN (1)]; }
  void m193() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = 1.5]; }
  void m194() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId < 1.5]; }
  void m195() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId IN (1.5)]; }
  void m196() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = true]; }
  void m197() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId < true]; }
  void m198() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId IN (true)]; }
  void m199() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId < null]; }
}
// next class
public class Sb_Qa_Query_2C {
  void m0() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = 2020-01-01]; }
  void m1() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId < 2020-01-01]; }
  void m2() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId IN (2020-01-01)]; }
  void m3() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = 2020-01-01T00:00:00Z]; }
  void m4() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId < 2020-01-01T00:00:00Z]; }
  void m5() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId IN (2020-01-01T00:00:00Z)]; }
  void m6() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = 12:00:00.000Z]; }
  void m7() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId < 12:00:00.000Z]; }
  void m8() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId IN (12:00:00.000Z)]; }
  void m9() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = TODAY]; }
  void m10() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId < TODAY]; }
  void m11() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId IN (TODAY)]; }
  void m12() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = LAST_N_DAYS:3]; }
  void m13() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId < LAST_N_DAYS:3]; }
  void m14() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId IN (LAST_N_DAYS:3)]; }
  void m15() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = THIS_MONTH]; }
  void m16() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId < THIS_MONTH]; }
  void m17() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId IN (THIS_MONTH)]; }
  void m18() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId LIKE 'a%']; }
  void m19() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId INCLUDES ('a')]; }
  void m20() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId EXCLUDES ('a;b')]; }
  void m21() { List<SObject> x = [SELECT Id FROM Account WHERE OwnerId = 'a' AND OwnerId = 1]; }
  void m22() { List<SObject> x = [SELECT Id FROM Account WHERE Name = 1]; }
  void m23() { List<SObject> x = [SELECT Id FROM Account WHERE Name < 1]; }
  void m24() { List<SObject> x = [SELECT Id FROM Account WHERE Name IN (1)]; }
  void m25() { List<SObject> x = [SELECT Id FROM Account WHERE Name = 1.5]; }
  void m26() { List<SObject> x = [SELECT Id FROM Account WHERE Name < 1.5]; }
  void m27() { List<SObject> x = [SELECT Id FROM Account WHERE Name IN (1.5)]; }
  void m28() { List<SObject> x = [SELECT Id FROM Account WHERE Name = true]; }
  void m29() { List<SObject> x = [SELECT Id FROM Account WHERE Name < true]; }
  void m30() { List<SObject> x = [SELECT Id FROM Account WHERE Name IN (true)]; }
  void m31() { List<SObject> x = [SELECT Id FROM Account WHERE Name < null]; }
  void m32() { List<SObject> x = [SELECT Id FROM Account WHERE Name = 2020-01-01]; }
  void m33() { List<SObject> x = [SELECT Id FROM Account WHERE Name < 2020-01-01]; }
  void m34() { List<SObject> x = [SELECT Id FROM Account WHERE Name IN (2020-01-01)]; }
  void m35() { List<SObject> x = [SELECT Id FROM Account WHERE Name = 2020-01-01T00:00:00Z]; }
  void m36() { List<SObject> x = [SELECT Id FROM Account WHERE Name < 2020-01-01T00:00:00Z]; }
  void m37() { List<SObject> x = [SELECT Id FROM Account WHERE Name IN (2020-01-01T00:00:00Z)]; }
  void m38() { List<SObject> x = [SELECT Id FROM Account WHERE Name = 12:00:00.000Z]; }
  void m39() { List<SObject> x = [SELECT Id FROM Account WHERE Name < 12:00:00.000Z]; }
  void m40() { List<SObject> x = [SELECT Id FROM Account WHERE Name IN (12:00:00.000Z)]; }
  void m41() { List<SObject> x = [SELECT Id FROM Account WHERE Name = TODAY]; }
  void m42() { List<SObject> x = [SELECT Id FROM Account WHERE Name < TODAY]; }
  void m43() { List<SObject> x = [SELECT Id FROM Account WHERE Name IN (TODAY)]; }
  void m44() { List<SObject> x = [SELECT Id FROM Account WHERE Name = LAST_N_DAYS:3]; }
  void m45() { List<SObject> x = [SELECT Id FROM Account WHERE Name < LAST_N_DAYS:3]; }
  void m46() { List<SObject> x = [SELECT Id FROM Account WHERE Name IN (LAST_N_DAYS:3)]; }
  void m47() { List<SObject> x = [SELECT Id FROM Account WHERE Name = THIS_MONTH]; }
  void m48() { List<SObject> x = [SELECT Id FROM Account WHERE Name < THIS_MONTH]; }
  void m49() { List<SObject> x = [SELECT Id FROM Account WHERE Name IN (THIS_MONTH)]; }
  void m50() { List<SObject> x = [SELECT Id FROM Account WHERE Name INCLUDES ('a')]; }
  void m51() { List<SObject> x = [SELECT Id FROM Account WHERE Name EXCLUDES ('a;b')]; }
  void m52() { List<SObject> x = [SELECT Id FROM Account WHERE Name = 'a' AND Name = 1]; }
  void m53() { List<SObject> x = [SELECT Id FROM Account WHERE Description = 'abc']; }
  void m54() { List<SObject> x = [SELECT Id FROM Account WHERE Description < 'abc']; }
  void m55() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN ('abc')]; }
  void m56() { List<SObject> x = [SELECT Id FROM Account WHERE Description = '']; }
  void m57() { List<SObject> x = [SELECT Id FROM Account WHERE Description < '']; }
  void m58() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN ('')]; }
  void m59() { List<SObject> x = [SELECT Id FROM Account WHERE Description = 1]; }
  void m60() { List<SObject> x = [SELECT Id FROM Account WHERE Description < 1]; }
  void m61() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN (1)]; }
  void m62() { List<SObject> x = [SELECT Id FROM Account WHERE Description = 1.5]; }
  void m63() { List<SObject> x = [SELECT Id FROM Account WHERE Description < 1.5]; }
  void m64() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN (1.5)]; }
  void m65() { List<SObject> x = [SELECT Id FROM Account WHERE Description = true]; }
  void m66() { List<SObject> x = [SELECT Id FROM Account WHERE Description < true]; }
  void m67() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN (true)]; }
  void m68() { List<SObject> x = [SELECT Id FROM Account WHERE Description = null]; }
  void m69() { List<SObject> x = [SELECT Id FROM Account WHERE Description < null]; }
  void m70() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN (null)]; }
  void m71() { List<SObject> x = [SELECT Id FROM Account WHERE Description = 2020-01-01]; }
  void m72() { List<SObject> x = [SELECT Id FROM Account WHERE Description < 2020-01-01]; }
  void m73() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN (2020-01-01)]; }
  void m74() { List<SObject> x = [SELECT Id FROM Account WHERE Description = 2020-01-01T00:00:00Z]; }
  void m75() { List<SObject> x = [SELECT Id FROM Account WHERE Description < 2020-01-01T00:00:00Z]; }
  void m76() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN (2020-01-01T00:00:00Z)]; }
  void m77() { List<SObject> x = [SELECT Id FROM Account WHERE Description = 12:00:00.000Z]; }
  void m78() { List<SObject> x = [SELECT Id FROM Account WHERE Description < 12:00:00.000Z]; }
  void m79() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN (12:00:00.000Z)]; }
  void m80() { List<SObject> x = [SELECT Id FROM Account WHERE Description = TODAY]; }
  void m81() { List<SObject> x = [SELECT Id FROM Account WHERE Description < TODAY]; }
  void m82() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN (TODAY)]; }
  void m83() { List<SObject> x = [SELECT Id FROM Account WHERE Description = LAST_N_DAYS:3]; }
  void m84() { List<SObject> x = [SELECT Id FROM Account WHERE Description < LAST_N_DAYS:3]; }
  void m85() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN (LAST_N_DAYS:3)]; }
  void m86() { List<SObject> x = [SELECT Id FROM Account WHERE Description = THIS_MONTH]; }
  void m87() { List<SObject> x = [SELECT Id FROM Account WHERE Description < THIS_MONTH]; }
  void m88() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN (THIS_MONTH)]; }
  void m89() { List<SObject> x = [SELECT Id FROM Account WHERE Description = '001000000000001AAA']; }
  void m90() { List<SObject> x = [SELECT Id FROM Account WHERE Description < '001000000000001AAA']; }
  void m91() { List<SObject> x = [SELECT Id FROM Account WHERE Description IN ('001000000000001AAA')]; }
  void m92() { List<SObject> x = [SELECT Id FROM Account WHERE Description LIKE 'a%']; }
  void m93() { List<SObject> x = [SELECT Id FROM Account WHERE Description INCLUDES ('a')]; }
  void m94() { List<SObject> x = [SELECT Id FROM Account WHERE Description EXCLUDES ('a;b')]; }
  void m95() { List<SObject> x = [SELECT Id FROM Account WHERE Description = 'a' AND Description = 1]; }
  void m96() { List<SObject> x = [SELECT Id FROM Account WHERE NOT Description = null]; }
  void m97() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = 'abc']; }
  void m98() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue < 'abc']; }
  void m99() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue IN ('abc')]; }
  void m100() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = '']; }
  void m101() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue < '']; }
  void m102() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue IN ('')]; }
  void m103() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = true]; }
  void m104() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue < true]; }
  void m105() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue IN (true)]; }
  void m106() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue < null]; }
  void m107() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = 2020-01-01]; }
  void m108() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue < 2020-01-01]; }
  void m109() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue IN (2020-01-01)]; }
  void m110() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = 2020-01-01T00:00:00Z]; }
  void m111() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue < 2020-01-01T00:00:00Z]; }
  void m112() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue IN (2020-01-01T00:00:00Z)]; }
  void m113() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = 12:00:00.000Z]; }
  void m114() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue < 12:00:00.000Z]; }
  void m115() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue IN (12:00:00.000Z)]; }
  void m116() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = TODAY]; }
  void m117() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue < TODAY]; }
  void m118() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue IN (TODAY)]; }
  void m119() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = LAST_N_DAYS:3]; }
  void m120() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue < LAST_N_DAYS:3]; }
  void m121() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue IN (LAST_N_DAYS:3)]; }
  void m122() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = THIS_MONTH]; }
  void m123() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue < THIS_MONTH]; }
  void m124() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue IN (THIS_MONTH)]; }
  void m125() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = '001000000000001AAA']; }
  void m126() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue < '001000000000001AAA']; }
  void m127() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue IN ('001000000000001AAA')]; }
  void m128() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue LIKE 'a%']; }
  void m129() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue INCLUDES ('a')]; }
  void m130() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue EXCLUDES ('a;b')]; }
  void m131() { List<SObject> x = [SELECT Id FROM Account WHERE AnnualRevenue = 'a' AND AnnualRevenue = 1]; }
  void m132() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = 'abc']; }
  void m133() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees < 'abc']; }
  void m134() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees IN ('abc')]; }
  void m135() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = '']; }
  void m136() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees < '']; }
  void m137() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees IN ('')]; }
  void m138() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = 1.5]; }
  void m139() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees < 1.5]; }
  void m140() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees IN (1.5)]; }
  void m141() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = true]; }
  void m142() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees < true]; }
  void m143() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees IN (true)]; }
  void m144() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees < null]; }
  void m145() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = 2020-01-01]; }
  void m146() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees < 2020-01-01]; }
  void m147() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees IN (2020-01-01)]; }
  void m148() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = 2020-01-01T00:00:00Z]; }
  void m149() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees < 2020-01-01T00:00:00Z]; }
  void m150() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees IN (2020-01-01T00:00:00Z)]; }
  void m151() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = 12:00:00.000Z]; }
  void m152() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees < 12:00:00.000Z]; }
  void m153() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees IN (12:00:00.000Z)]; }
  void m154() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = TODAY]; }
  void m155() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees < TODAY]; }
  void m156() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees IN (TODAY)]; }
  void m157() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = LAST_N_DAYS:3]; }
  void m158() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees < LAST_N_DAYS:3]; }
  void m159() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees IN (LAST_N_DAYS:3)]; }
  void m160() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = THIS_MONTH]; }
  void m161() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees < THIS_MONTH]; }
  void m162() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees IN (THIS_MONTH)]; }
  void m163() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = '001000000000001AAA']; }
  void m164() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees < '001000000000001AAA']; }
  void m165() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees IN ('001000000000001AAA')]; }
  void m166() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees LIKE 'a%']; }
  void m167() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees INCLUDES ('a')]; }
  void m168() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees EXCLUDES ('a;b')]; }
  void m169() { List<SObject> x = [SELECT Id FROM Account WHERE NumberOfEmployees = 'a' AND NumberOfEmployees = 1]; }
  void m170() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = 'abc']; }
  void m171() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate < 'abc']; }
  void m172() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate IN ('abc')]; }
  void m173() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = '']; }
  void m174() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate < '']; }
  void m175() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate IN ('')]; }
  void m176() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = 1]; }
  void m177() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate < 1]; }
  void m178() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate IN (1)]; }
  void m179() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = 1.5]; }
  void m180() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate < 1.5]; }
  void m181() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate IN (1.5)]; }
  void m182() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = true]; }
  void m183() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate < true]; }
  void m184() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate IN (true)]; }
  void m185() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate < null]; }
  void m186() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = 2020-01-01]; }
  void m187() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate < 2020-01-01]; }
  void m188() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate IN (2020-01-01)]; }
  void m189() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = 12:00:00.000Z]; }
  void m190() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate < 12:00:00.000Z]; }
  void m191() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate IN (12:00:00.000Z)]; }
  void m192() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = '001000000000001AAA']; }
  void m193() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate < '001000000000001AAA']; }
  void m194() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate IN ('001000000000001AAA')]; }
  void m195() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate LIKE 'a%']; }
  void m196() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate INCLUDES ('a')]; }
  void m197() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate EXCLUDES ('a;b')]; }
  void m198() { List<SObject> x = [SELECT Id FROM Account WHERE CreatedDate = 'a' AND CreatedDate = 1]; }
  void m199() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = 'abc']; }
}
// next class
public class Sb_Qa_Query_3C {
  void m0() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < 'abc']; }
  void m1() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted IN ('abc')]; }
  void m2() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = '']; }
  void m3() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < '']; }
  void m4() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted IN ('')]; }
  void m5() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = 1]; }
  void m6() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < 1]; }
  void m7() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted IN (1)]; }
  void m8() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = 1.5]; }
  void m9() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < 1.5]; }
  void m10() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted IN (1.5)]; }
  void m11() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < true]; }
  void m12() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < null]; }
  void m13() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = 2020-01-01]; }
  void m14() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < 2020-01-01]; }
  void m15() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted IN (2020-01-01)]; }
  void m16() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = 2020-01-01T00:00:00Z]; }
  void m17() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < 2020-01-01T00:00:00Z]; }
  void m18() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted IN (2020-01-01T00:00:00Z)]; }
  void m19() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = 12:00:00.000Z]; }
  void m20() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < 12:00:00.000Z]; }
  void m21() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted IN (12:00:00.000Z)]; }
  void m22() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = TODAY]; }
  void m23() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < TODAY]; }
  void m24() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted IN (TODAY)]; }
  void m25() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = LAST_N_DAYS:3]; }
  void m26() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < LAST_N_DAYS:3]; }
  void m27() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted IN (LAST_N_DAYS:3)]; }
  void m28() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = THIS_MONTH]; }
  void m29() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < THIS_MONTH]; }
  void m30() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted IN (THIS_MONTH)]; }
  void m31() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = '001000000000001AAA']; }
  void m32() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted < '001000000000001AAA']; }
  void m33() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted IN ('001000000000001AAA')]; }
  void m34() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted LIKE 'a%']; }
  void m35() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted INCLUDES ('a')]; }
  void m36() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted EXCLUDES ('a;b')]; }
  void m37() { List<SObject> x = [SELECT Id FROM Account WHERE IsDeleted = 'a' AND IsDeleted = 1]; }
  void m38() { List<SObject> x = [SELECT Id FROM Account WHERE Industry = 1]; }
  void m39() { List<SObject> x = [SELECT Id FROM Account WHERE Industry < 1]; }
  void m40() { List<SObject> x = [SELECT Id FROM Account WHERE Industry IN (1)]; }
  void m41() { List<SObject> x = [SELECT Id FROM Account WHERE Industry = 1.5]; }
  void m42() { List<SObject> x = [SELECT Id FROM Account WHERE Industry < 1.5]; }
  void m43() { List<SObject> x = [SELECT Id FROM Account WHERE Industry IN (1.5)]; }
  void m44() { List<SObject> x = [SELECT Id FROM Account WHERE Industry = true]; }
  void m45() { List<SObject> x = [SELECT Id FROM Account WHERE Industry < true]; }
  void m46() { List<SObject> x = [SELECT Id FROM Account WHERE Industry IN (true)]; }
  void m47() { List<SObject> x = [SELECT Id FROM Account WHERE Industry < null]; }
  void m48() { List<SObject> x = [SELECT Id FROM Account WHERE Industry = 2020-01-01]; }
  void m49() { List<SObject> x = [SELECT Id FROM Account WHERE Industry < 2020-01-01]; }
  void m50() { List<SObject> x = [SELECT Id FROM Account WHERE Industry IN (2020-01-01)]; }
  void m51() { List<SObject> x = [SELECT Id FROM Account WHERE Industry = 2020-01-01T00:00:00Z]; }
  void m52() { List<SObject> x = [SELECT Id FROM Account WHERE Industry < 2020-01-01T00:00:00Z]; }
  void m53() { List<SObject> x = [SELECT Id FROM Account WHERE Industry IN (2020-01-01T00:00:00Z)]; }
  void m54() { List<SObject> x = [SELECT Id FROM Account WHERE Industry = 12:00:00.000Z]; }
  void m55() { List<SObject> x = [SELECT Id FROM Account WHERE Industry < 12:00:00.000Z]; }
  void m56() { List<SObject> x = [SELECT Id FROM Account WHERE Industry IN (12:00:00.000Z)]; }
  void m57() { List<SObject> x = [SELECT Id FROM Account WHERE Industry = TODAY]; }
  void m58() { List<SObject> x = [SELECT Id FROM Account WHERE Industry < TODAY]; }
  void m59() { List<SObject> x = [SELECT Id FROM Account WHERE Industry IN (TODAY)]; }
  void m60() { List<SObject> x = [SELECT Id FROM Account WHERE Industry = LAST_N_DAYS:3]; }
  void m61() { List<SObject> x = [SELECT Id FROM Account WHERE Industry < LAST_N_DAYS:3]; }
  void m62() { List<SObject> x = [SELECT Id FROM Account WHERE Industry IN (LAST_N_DAYS:3)]; }
  void m63() { List<SObject> x = [SELECT Id FROM Account WHERE Industry = THIS_MONTH]; }
  void m64() { List<SObject> x = [SELECT Id FROM Account WHERE Industry < THIS_MONTH]; }
  void m65() { List<SObject> x = [SELECT Id FROM Account WHERE Industry IN (THIS_MONTH)]; }
  void m66() { List<SObject> x = [SELECT Id FROM Account WHERE Industry INCLUDES ('a')]; }
  void m67() { List<SObject> x = [SELECT Id FROM Account WHERE Industry EXCLUDES ('a;b')]; }
  void m68() { List<SObject> x = [SELECT Id FROM Account WHERE Industry = 'a' AND Industry = 1]; }
  void m69() { List<SObject> x = [SELECT Id FROM Account WHERE Website = 1]; }
  void m70() { List<SObject> x = [SELECT Id FROM Account WHERE Website < 1]; }
  void m71() { List<SObject> x = [SELECT Id FROM Account WHERE Website IN (1)]; }
  void m72() { List<SObject> x = [SELECT Id FROM Account WHERE Website = 1.5]; }
  void m73() { List<SObject> x = [SELECT Id FROM Account WHERE Website < 1.5]; }
  void m74() { List<SObject> x = [SELECT Id FROM Account WHERE Website IN (1.5)]; }
  void m75() { List<SObject> x = [SELECT Id FROM Account WHERE Website = true]; }
  void m76() { List<SObject> x = [SELECT Id FROM Account WHERE Website < true]; }
  void m77() { List<SObject> x = [SELECT Id FROM Account WHERE Website IN (true)]; }
  void m78() { List<SObject> x = [SELECT Id FROM Account WHERE Website < null]; }
  void m79() { List<SObject> x = [SELECT Id FROM Account WHERE Website = 2020-01-01]; }
  void m80() { List<SObject> x = [SELECT Id FROM Account WHERE Website < 2020-01-01]; }
  void m81() { List<SObject> x = [SELECT Id FROM Account WHERE Website IN (2020-01-01)]; }
  void m82() { List<SObject> x = [SELECT Id FROM Account WHERE Website = 2020-01-01T00:00:00Z]; }
  void m83() { List<SObject> x = [SELECT Id FROM Account WHERE Website < 2020-01-01T00:00:00Z]; }
  void m84() { List<SObject> x = [SELECT Id FROM Account WHERE Website IN (2020-01-01T00:00:00Z)]; }
  void m85() { List<SObject> x = [SELECT Id FROM Account WHERE Website = 12:00:00.000Z]; }
  void m86() { List<SObject> x = [SELECT Id FROM Account WHERE Website < 12:00:00.000Z]; }
  void m87() { List<SObject> x = [SELECT Id FROM Account WHERE Website IN (12:00:00.000Z)]; }
  void m88() { List<SObject> x = [SELECT Id FROM Account WHERE Website = TODAY]; }
  void m89() { List<SObject> x = [SELECT Id FROM Account WHERE Website < TODAY]; }
  void m90() { List<SObject> x = [SELECT Id FROM Account WHERE Website IN (TODAY)]; }
  void m91() { List<SObject> x = [SELECT Id FROM Account WHERE Website = LAST_N_DAYS:3]; }
  void m92() { List<SObject> x = [SELECT Id FROM Account WHERE Website < LAST_N_DAYS:3]; }
  void m93() { List<SObject> x = [SELECT Id FROM Account WHERE Website IN (LAST_N_DAYS:3)]; }
  void m94() { List<SObject> x = [SELECT Id FROM Account WHERE Website = THIS_MONTH]; }
  void m95() { List<SObject> x = [SELECT Id FROM Account WHERE Website < THIS_MONTH]; }
  void m96() { List<SObject> x = [SELECT Id FROM Account WHERE Website IN (THIS_MONTH)]; }
  void m97() { List<SObject> x = [SELECT Id FROM Account WHERE Website INCLUDES ('a')]; }
  void m98() { List<SObject> x = [SELECT Id FROM Account WHERE Website EXCLUDES ('a;b')]; }
  void m99() { List<SObject> x = [SELECT Id FROM Account WHERE Website = 'a' AND Website = 1]; }
  void m100() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude = 'abc']; }
  void m101() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude < 'abc']; }
  void m102() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude IN ('abc')]; }
  void m103() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude = '']; }
  void m104() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude < '']; }
  void m105() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude IN ('')]; }
  void m106() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude = true]; }
  void m107() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude < true]; }
  void m108() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude IN (true)]; }
  void m109() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude < null]; }
  void m110() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude = 2020-01-01]; }
  void m111() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude < 2020-01-01]; }
  void m112() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude IN (2020-01-01)]; }
  void m113() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude = 2020-01-01T00:00:00Z]; }
  void m114() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude < 2020-01-01T00:00:00Z]; }
  void m115() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude IN (2020-01-01T00:00:00Z)]; }
  void m116() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude = 12:00:00.000Z]; }
  void m117() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude < 12:00:00.000Z]; }
  void m118() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude IN (12:00:00.000Z)]; }
  void m119() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude = TODAY]; }
  void m120() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude < TODAY]; }
  void m121() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude IN (TODAY)]; }
  void m122() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude = LAST_N_DAYS:3]; }
  void m123() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude < LAST_N_DAYS:3]; }
  void m124() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude IN (LAST_N_DAYS:3)]; }
  void m125() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude = THIS_MONTH]; }
  void m126() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude < THIS_MONTH]; }
  void m127() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude IN (THIS_MONTH)]; }
  void m128() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude = '001000000000001AAA']; }
  void m129() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude < '001000000000001AAA']; }
  void m130() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude IN ('001000000000001AAA')]; }
  void m131() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude LIKE 'a%']; }
  void m132() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude INCLUDES ('a')]; }
  void m133() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude EXCLUDES ('a;b')]; }
  void m134() { List<SObject> x = [SELECT Id FROM Account WHERE BillingLatitude = 'a' AND BillingLatitude = 1]; }
  void m135() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = 'abc']; }
  void m136() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate < 'abc']; }
  void m137() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate IN ('abc')]; }
  void m138() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = '']; }
  void m139() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate < '']; }
  void m140() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate IN ('')]; }
  void m141() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = 1]; }
  void m142() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate < 1]; }
  void m143() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate IN (1)]; }
  void m144() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = 1.5]; }
  void m145() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate < 1.5]; }
  void m146() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate IN (1.5)]; }
  void m147() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = true]; }
  void m148() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate < true]; }
  void m149() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate IN (true)]; }
  void m150() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate < null]; }
  void m151() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = 2020-01-01T00:00:00Z]; }
  void m152() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate < 2020-01-01T00:00:00Z]; }
  void m153() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate IN (2020-01-01T00:00:00Z)]; }
  void m154() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = 12:00:00.000Z]; }
  void m155() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate < 12:00:00.000Z]; }
  void m156() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate IN (12:00:00.000Z)]; }
  void m157() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = '001000000000001AAA']; }
  void m158() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate < '001000000000001AAA']; }
  void m159() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate IN ('001000000000001AAA')]; }
  void m160() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate LIKE 'a%']; }
  void m161() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate INCLUDES ('a')]; }
  void m162() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate EXCLUDES ('a;b')]; }
  void m163() { List<SObject> x = [SELECT Id FROM Contact WHERE Birthdate = 'a' AND Birthdate = 1]; }
  void m164() { List<SObject> x = [SELECT Id FROM Contact WHERE Email = 1]; }
  void m165() { List<SObject> x = [SELECT Id FROM Contact WHERE Email < 1]; }
  void m166() { List<SObject> x = [SELECT Id FROM Contact WHERE Email IN (1)]; }
  void m167() { List<SObject> x = [SELECT Id FROM Contact WHERE Email = 1.5]; }
  void m168() { List<SObject> x = [SELECT Id FROM Contact WHERE Email < 1.5]; }
  void m169() { List<SObject> x = [SELECT Id FROM Contact WHERE Email IN (1.5)]; }
  void m170() { List<SObject> x = [SELECT Id FROM Contact WHERE Email = true]; }
  void m171() { List<SObject> x = [SELECT Id FROM Contact WHERE Email < true]; }
  void m172() { List<SObject> x = [SELECT Id FROM Contact WHERE Email IN (true)]; }
  void m173() { List<SObject> x = [SELECT Id FROM Contact WHERE Email < null]; }
  void m174() { List<SObject> x = [SELECT Id FROM Contact WHERE Email = 2020-01-01]; }
  void m175() { List<SObject> x = [SELECT Id FROM Contact WHERE Email < 2020-01-01]; }
  void m176() { List<SObject> x = [SELECT Id FROM Contact WHERE Email IN (2020-01-01)]; }
  void m177() { List<SObject> x = [SELECT Id FROM Contact WHERE Email = 2020-01-01T00:00:00Z]; }
  void m178() { List<SObject> x = [SELECT Id FROM Contact WHERE Email < 2020-01-01T00:00:00Z]; }
  void m179() { List<SObject> x = [SELECT Id FROM Contact WHERE Email IN (2020-01-01T00:00:00Z)]; }
  void m180() { List<SObject> x = [SELECT Id FROM Contact WHERE Email = 12:00:00.000Z]; }
  void m181() { List<SObject> x = [SELECT Id FROM Contact WHERE Email < 12:00:00.000Z]; }
  void m182() { List<SObject> x = [SELECT Id FROM Contact WHERE Email IN (12:00:00.000Z)]; }
  void m183() { List<SObject> x = [SELECT Id FROM Contact WHERE Email = TODAY]; }
  void m184() { List<SObject> x = [SELECT Id FROM Contact WHERE Email < TODAY]; }
  void m185() { List<SObject> x = [SELECT Id FROM Contact WHERE Email IN (TODAY)]; }
  void m186() { List<SObject> x = [SELECT Id FROM Contact WHERE Email = LAST_N_DAYS:3]; }
  void m187() { List<SObject> x = [SELECT Id FROM Contact WHERE Email < LAST_N_DAYS:3]; }
  void m188() { List<SObject> x = [SELECT Id FROM Contact WHERE Email IN (LAST_N_DAYS:3)]; }
  void m189() { List<SObject> x = [SELECT Id FROM Contact WHERE Email = THIS_MONTH]; }
  void m190() { List<SObject> x = [SELECT Id FROM Contact WHERE Email < THIS_MONTH]; }
  void m191() { List<SObject> x = [SELECT Id FROM Contact WHERE Email IN (THIS_MONTH)]; }
  void m192() { List<SObject> x = [SELECT Id FROM Contact WHERE Email INCLUDES ('a')]; }
  void m193() { List<SObject> x = [SELECT Id FROM Contact WHERE Email EXCLUDES ('a;b')]; }
  void m194() { List<SObject> x = [SELECT Id FROM Contact WHERE Email = 'a' AND Email = 1]; }
  void m195() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = 'abc']; }
  void m196() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < 'abc']; }
  void m197() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN ('abc')]; }
  void m198() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = '']; }
  void m199() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < '']; }
}
// next class
public class Sb_Qa_Query_4C {
  void m0() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN ('')]; }
  void m1() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = 1]; }
  void m2() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < 1]; }
  void m3() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN (1)]; }
  void m4() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = 1.5]; }
  void m5() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < 1.5]; }
  void m6() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN (1.5)]; }
  void m7() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = true]; }
  void m8() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < true]; }
  void m9() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN (true)]; }
  void m10() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = null]; }
  void m11() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < null]; }
  void m12() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN (null)]; }
  void m13() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = 2020-01-01]; }
  void m14() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < 2020-01-01]; }
  void m15() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN (2020-01-01)]; }
  void m16() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = 2020-01-01T00:00:00Z]; }
  void m17() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < 2020-01-01T00:00:00Z]; }
  void m18() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN (2020-01-01T00:00:00Z)]; }
  void m19() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = 12:00:00.000Z]; }
  void m20() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < 12:00:00.000Z]; }
  void m21() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN (12:00:00.000Z)]; }
  void m22() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = TODAY]; }
  void m23() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < TODAY]; }
  void m24() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN (TODAY)]; }
  void m25() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = LAST_N_DAYS:3]; }
  void m26() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < LAST_N_DAYS:3]; }
  void m27() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN (LAST_N_DAYS:3)]; }
  void m28() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = THIS_MONTH]; }
  void m29() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < THIS_MONTH]; }
  void m30() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN (THIS_MONTH)]; }
  void m31() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = '001000000000001AAA']; }
  void m32() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress < '001000000000001AAA']; }
  void m33() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress IN ('001000000000001AAA')]; }
  void m34() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress LIKE 'a%']; }
  void m35() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress INCLUDES ('a')]; }
  void m36() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress EXCLUDES ('a;b')]; }
  void m37() { List<SObject> x = [SELECT Id FROM Account WHERE BillingAddress = 'a' AND BillingAddress = 1]; }
  void m38() { List<SObject> x = [SELECT Id FROM Account WHERE NOT BillingAddress = null]; }
  void m39() { List<SObject> x = [SELECT Id FROM Account WHERE Phone = 1]; }
  void m40() { List<SObject> x = [SELECT Id FROM Account WHERE Phone < 1]; }
  void m41() { List<SObject> x = [SELECT Id FROM Account WHERE Phone IN (1)]; }
  void m42() { List<SObject> x = [SELECT Id FROM Account WHERE Phone = 1.5]; }
  void m43() { List<SObject> x = [SELECT Id FROM Account WHERE Phone < 1.5]; }
  void m44() { List<SObject> x = [SELECT Id FROM Account WHERE Phone IN (1.5)]; }
  void m45() { List<SObject> x = [SELECT Id FROM Account WHERE Phone = true]; }
  void m46() { List<SObject> x = [SELECT Id FROM Account WHERE Phone < true]; }
  void m47() { List<SObject> x = [SELECT Id FROM Account WHERE Phone IN (true)]; }
  void m48() { List<SObject> x = [SELECT Id FROM Account WHERE Phone < null]; }
  void m49() { List<SObject> x = [SELECT Id FROM Account WHERE Phone = 2020-01-01]; }
  void m50() { List<SObject> x = [SELECT Id FROM Account WHERE Phone < 2020-01-01]; }
  void m51() { List<SObject> x = [SELECT Id FROM Account WHERE Phone IN (2020-01-01)]; }
  void m52() { List<SObject> x = [SELECT Id FROM Account WHERE Phone = 2020-01-01T00:00:00Z]; }
  void m53() { List<SObject> x = [SELECT Id FROM Account WHERE Phone < 2020-01-01T00:00:00Z]; }
  void m54() { List<SObject> x = [SELECT Id FROM Account WHERE Phone IN (2020-01-01T00:00:00Z)]; }
  void m55() { List<SObject> x = [SELECT Id FROM Account WHERE Phone = 12:00:00.000Z]; }
  void m56() { List<SObject> x = [SELECT Id FROM Account WHERE Phone < 12:00:00.000Z]; }
  void m57() { List<SObject> x = [SELECT Id FROM Account WHERE Phone IN (12:00:00.000Z)]; }
  void m58() { List<SObject> x = [SELECT Id FROM Account WHERE Phone = TODAY]; }
  void m59() { List<SObject> x = [SELECT Id FROM Account WHERE Phone < TODAY]; }
  void m60() { List<SObject> x = [SELECT Id FROM Account WHERE Phone IN (TODAY)]; }
  void m61() { List<SObject> x = [SELECT Id FROM Account WHERE Phone = LAST_N_DAYS:3]; }
  void m62() { List<SObject> x = [SELECT Id FROM Account WHERE Phone < LAST_N_DAYS:3]; }
  void m63() { List<SObject> x = [SELECT Id FROM Account WHERE Phone IN (LAST_N_DAYS:3)]; }
  void m64() { List<SObject> x = [SELECT Id FROM Account WHERE Phone = THIS_MONTH]; }
  void m65() { List<SObject> x = [SELECT Id FROM Account WHERE Phone < THIS_MONTH]; }
  void m66() { List<SObject> x = [SELECT Id FROM Account WHERE Phone IN (THIS_MONTH)]; }
  void m67() { List<SObject> x = [SELECT Id FROM Account WHERE Phone INCLUDES ('a')]; }
  void m68() { List<SObject> x = [SELECT Id FROM Account WHERE Phone EXCLUDES ('a;b')]; }
  void m69() { List<SObject> x = [SELECT Id FROM Account WHERE Phone = 'a' AND Phone = 1]; }
  void m70() { Object x = [SELECT Id FROM Account ORDER BY Id]; }
  void m71() { Object x = [SELECT Id FROM Account ORDER BY Id DESC NULLS LAST]; }
  void m72() { Object x = [SELECT Id FROM Account GROUP BY Id]; }
  void m73() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY Id]; }
  void m74() { Object x = [SELECT Id FROM Account]; }
  void m75() { Object x = [SELECT COUNT(Id) FROM Account]; }
  void m76() { Object x = [SELECT COUNT_DISTINCT(Id) FROM Account]; }
  void m77() { Object x = [SELECT SUM(Id) FROM Account]; }
  void m78() { Object x = [SELECT AVG(Id) FROM Account]; }
  void m79() { Object x = [SELECT MIN(Id) FROM Account]; }
  void m80() { Object x = [SELECT MAX(Id) FROM Account]; }
  void m81() { Object x = [SELECT CALENDAR_YEAR(Id) FROM Account]; }
  void m82() { Object x = [SELECT HOUR_IN_DAY(Id) FROM Account]; }
  void m83() { Object x = [SELECT DAY_ONLY(Id) FROM Account]; }
  void m84() { Object x = [SELECT toLabel(Id) FROM Account]; }
  void m85() { Object x = [SELECT FORMAT(Id) FROM Account]; }
  void m86() { Object x = [SELECT convertCurrency(Id) FROM Account]; }
  void m87() { Object x = [SELECT CALENDAR_MONTH(Id) FROM Account GROUP BY CALENDAR_MONTH(Id)]; }
  void m88() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(Id) = 1]; }
  void m89() { Object x = [SELECT DAY_ONLY(Id) FROM Account GROUP BY DAY_ONLY(Id)]; }
  void m90() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(Id) = 1]; }
  void m91() { Object x = [SELECT Id FROM Account GROUP BY ROLLUP(Id)]; }
  void m92() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY Id HAVING Id != null]; }
  void m93() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY Id ORDER BY Id]; }
  void m94() { Object x = [SELECT Id FROM Account ORDER BY OwnerId]; }
  void m95() { Object x = [SELECT Id FROM Account ORDER BY OwnerId DESC NULLS LAST]; }
  void m96() { Object x = [SELECT OwnerId FROM Account GROUP BY OwnerId]; }
  void m97() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY OwnerId]; }
  void m98() { Object x = [SELECT OwnerId FROM Account]; }
  void m99() { Object x = [SELECT COUNT(OwnerId) FROM Account]; }
  void m100() { Object x = [SELECT COUNT_DISTINCT(OwnerId) FROM Account]; }
  void m101() { Object x = [SELECT SUM(OwnerId) FROM Account]; }
  void m102() { Object x = [SELECT AVG(OwnerId) FROM Account]; }
  void m103() { Object x = [SELECT MIN(OwnerId) FROM Account]; }
  void m104() { Object x = [SELECT MAX(OwnerId) FROM Account]; }
  void m105() { Object x = [SELECT CALENDAR_YEAR(OwnerId) FROM Account]; }
  void m106() { Object x = [SELECT HOUR_IN_DAY(OwnerId) FROM Account]; }
  void m107() { Object x = [SELECT DAY_ONLY(OwnerId) FROM Account]; }
  void m108() { Object x = [SELECT toLabel(OwnerId) FROM Account]; }
  void m109() { Object x = [SELECT FORMAT(OwnerId) FROM Account]; }
  void m110() { Object x = [SELECT convertCurrency(OwnerId) FROM Account]; }
  void m111() { Object x = [SELECT CALENDAR_MONTH(OwnerId) FROM Account GROUP BY CALENDAR_MONTH(OwnerId)]; }
  void m112() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(OwnerId) = 1]; }
  void m113() { Object x = [SELECT DAY_ONLY(OwnerId) FROM Account GROUP BY DAY_ONLY(OwnerId)]; }
  void m114() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(OwnerId) = 1]; }
  void m115() { Object x = [SELECT OwnerId FROM Account GROUP BY ROLLUP(OwnerId)]; }
  void m116() { Object x = [SELECT Id FROM Account ORDER BY Name]; }
  void m117() { Object x = [SELECT Id FROM Account ORDER BY Name DESC NULLS LAST]; }
  void m118() { Object x = [SELECT Name FROM Account GROUP BY Name]; }
  void m119() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY Name]; }
  void m120() { Object x = [SELECT Name FROM Account]; }
  void m121() { Object x = [SELECT COUNT(Name) FROM Account]; }
  void m122() { Object x = [SELECT COUNT_DISTINCT(Name) FROM Account]; }
  void m123() { Object x = [SELECT SUM(Name) FROM Account]; }
  void m124() { Object x = [SELECT AVG(Name) FROM Account]; }
  void m125() { Object x = [SELECT MIN(Name) FROM Account]; }
  void m126() { Object x = [SELECT MAX(Name) FROM Account]; }
  void m127() { Object x = [SELECT CALENDAR_YEAR(Name) FROM Account]; }
  void m128() { Object x = [SELECT HOUR_IN_DAY(Name) FROM Account]; }
  void m129() { Object x = [SELECT DAY_ONLY(Name) FROM Account]; }
  void m130() { Object x = [SELECT toLabel(Name) FROM Account]; }
  void m131() { Object x = [SELECT FORMAT(Name) FROM Account]; }
  void m132() { Object x = [SELECT convertCurrency(Name) FROM Account]; }
  void m133() { Object x = [SELECT CALENDAR_MONTH(Name) FROM Account GROUP BY CALENDAR_MONTH(Name)]; }
  void m134() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(Name) = 1]; }
  void m135() { Object x = [SELECT DAY_ONLY(Name) FROM Account GROUP BY DAY_ONLY(Name)]; }
  void m136() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(Name) = 1]; }
  void m137() { Object x = [SELECT Name FROM Account GROUP BY ROLLUP(Name)]; }
  void m138() { Object x = [SELECT Id FROM Account ORDER BY Description]; }
  void m139() { Object x = [SELECT Description FROM Account GROUP BY Description]; }
  void m140() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY Description]; }
  void m141() { Object x = [SELECT Description FROM Account]; }
  void m142() { Object x = [SELECT COUNT(Description) FROM Account]; }
  void m143() { Object x = [SELECT COUNT_DISTINCT(Description) FROM Account]; }
  void m144() { Object x = [SELECT SUM(Description) FROM Account]; }
  void m145() { Object x = [SELECT AVG(Description) FROM Account]; }
  void m146() { Object x = [SELECT MIN(Description) FROM Account]; }
  void m147() { Object x = [SELECT MAX(Description) FROM Account]; }
  void m148() { Object x = [SELECT CALENDAR_YEAR(Description) FROM Account]; }
  void m149() { Object x = [SELECT HOUR_IN_DAY(Description) FROM Account]; }
  void m150() { Object x = [SELECT DAY_ONLY(Description) FROM Account]; }
  void m151() { Object x = [SELECT toLabel(Description) FROM Account]; }
  void m152() { Object x = [SELECT FORMAT(Description) FROM Account]; }
  void m153() { Object x = [SELECT convertCurrency(Description) FROM Account]; }
  void m154() { Object x = [SELECT CALENDAR_MONTH(Description) FROM Account GROUP BY CALENDAR_MONTH(Description)]; }
  void m155() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(Description) = 1]; }
  void m156() { Object x = [SELECT DAY_ONLY(Description) FROM Account GROUP BY DAY_ONLY(Description)]; }
  void m157() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(Description) = 1]; }
  void m158() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY Description HAVING Description != null]; }
  void m159() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY Id HAVING MAX(Description) != null]; }
  void m160() { Object x = [SELECT Id FROM Account ORDER BY AnnualRevenue]; }
  void m161() { Object x = [SELECT AnnualRevenue FROM Account GROUP BY AnnualRevenue]; }
  void m162() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY AnnualRevenue]; }
  void m163() { Object x = [SELECT AnnualRevenue FROM Account]; }
  void m164() { Object x = [SELECT COUNT(AnnualRevenue) FROM Account]; }
  void m165() { Object x = [SELECT COUNT_DISTINCT(AnnualRevenue) FROM Account]; }
  void m166() { Object x = [SELECT SUM(AnnualRevenue) FROM Account]; }
  void m167() { Object x = [SELECT AVG(AnnualRevenue) FROM Account]; }
  void m168() { Object x = [SELECT MIN(AnnualRevenue) FROM Account]; }
  void m169() { Object x = [SELECT MAX(AnnualRevenue) FROM Account]; }
  void m170() { Object x = [SELECT CALENDAR_YEAR(AnnualRevenue) FROM Account]; }
  void m171() { Object x = [SELECT HOUR_IN_DAY(AnnualRevenue) FROM Account]; }
  void m172() { Object x = [SELECT DAY_ONLY(AnnualRevenue) FROM Account]; }
  void m173() { Object x = [SELECT toLabel(AnnualRevenue) FROM Account]; }
  void m174() { Object x = [SELECT FORMAT(AnnualRevenue) FROM Account]; }
  void m175() { Object x = [SELECT convertCurrency(AnnualRevenue) FROM Account]; }
  void m176() { Object x = [SELECT CALENDAR_MONTH(AnnualRevenue) FROM Account GROUP BY CALENDAR_MONTH(AnnualRevenue)]; }
  void m177() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(AnnualRevenue) = 1]; }
  void m178() { Object x = [SELECT DAY_ONLY(AnnualRevenue) FROM Account GROUP BY DAY_ONLY(AnnualRevenue)]; }
  void m179() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(AnnualRevenue) = 1]; }
  void m180() { Object x = [SELECT Id FROM Account ORDER BY NumberOfEmployees]; }
  void m181() { Object x = [SELECT NumberOfEmployees FROM Account GROUP BY NumberOfEmployees]; }
  void m182() { Object x = [SELECT NumberOfEmployees FROM Account]; }
  void m183() { Object x = [SELECT COUNT(NumberOfEmployees) FROM Account]; }
  void m184() { Object x = [SELECT COUNT_DISTINCT(NumberOfEmployees) FROM Account]; }
  void m185() { Object x = [SELECT SUM(NumberOfEmployees) FROM Account]; }
  void m186() { Object x = [SELECT AVG(NumberOfEmployees) FROM Account]; }
  void m187() { Object x = [SELECT MIN(NumberOfEmployees) FROM Account]; }
  void m188() { Object x = [SELECT MAX(NumberOfEmployees) FROM Account]; }
  void m189() { Object x = [SELECT CALENDAR_YEAR(NumberOfEmployees) FROM Account]; }
  void m190() { Object x = [SELECT HOUR_IN_DAY(NumberOfEmployees) FROM Account]; }
  void m191() { Object x = [SELECT DAY_ONLY(NumberOfEmployees) FROM Account]; }
  void m192() { Object x = [SELECT toLabel(NumberOfEmployees) FROM Account]; }
  void m193() { Object x = [SELECT FORMAT(NumberOfEmployees) FROM Account]; }
  void m194() { Object x = [SELECT convertCurrency(NumberOfEmployees) FROM Account]; }
  void m195() { Object x = [SELECT CALENDAR_MONTH(NumberOfEmployees) FROM Account GROUP BY CALENDAR_MONTH(NumberOfEmployees)]; }
  void m196() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(NumberOfEmployees) = 1]; }
  void m197() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(NumberOfEmployees) = 1]; }
  void m198() { Object x = [SELECT Id FROM Account ORDER BY CreatedDate]; }
  void m199() { Object x = [SELECT CreatedDate FROM Account GROUP BY CreatedDate]; }
}
// next class
public class Sb_Qa_Query_5C {
  void m0() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY CreatedDate]; }
  void m1() { Object x = [SELECT CreatedDate FROM Account]; }
  void m2() { Object x = [SELECT COUNT(CreatedDate) FROM Account]; }
  void m3() { Object x = [SELECT COUNT_DISTINCT(CreatedDate) FROM Account]; }
  void m4() { Object x = [SELECT SUM(CreatedDate) FROM Account]; }
  void m5() { Object x = [SELECT AVG(CreatedDate) FROM Account]; }
  void m6() { Object x = [SELECT MIN(CreatedDate) FROM Account]; }
  void m7() { Object x = [SELECT MAX(CreatedDate) FROM Account]; }
  void m8() { Object x = [SELECT CALENDAR_YEAR(CreatedDate) FROM Account]; }
  void m9() { Object x = [SELECT toLabel(CreatedDate) FROM Account]; }
  void m10() { Object x = [SELECT FORMAT(CreatedDate) FROM Account]; }
  void m11() { Object x = [SELECT convertCurrency(CreatedDate) FROM Account]; }
  void m12() { Object x = [SELECT CALENDAR_MONTH(CreatedDate) FROM Account GROUP BY CALENDAR_MONTH(CreatedDate)]; }
  void m13() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(CreatedDate) = 1]; }
  void m14() { Object x = [SELECT DAY_ONLY(CreatedDate) FROM Account GROUP BY DAY_ONLY(CreatedDate)]; }
  void m15() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(CreatedDate) = 1]; }
  void m16() { Object x = [SELECT Id FROM Account ORDER BY IsDeleted]; }
  void m17() { Object x = [SELECT IsDeleted FROM Account GROUP BY IsDeleted]; }
  void m18() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY IsDeleted]; }
  void m19() { Object x = [SELECT IsDeleted FROM Account]; }
  void m20() { Object x = [SELECT COUNT(IsDeleted) FROM Account]; }
  void m21() { Object x = [SELECT COUNT_DISTINCT(IsDeleted) FROM Account]; }
  void m22() { Object x = [SELECT SUM(IsDeleted) FROM Account]; }
  void m23() { Object x = [SELECT AVG(IsDeleted) FROM Account]; }
  void m24() { Object x = [SELECT MIN(IsDeleted) FROM Account]; }
  void m25() { Object x = [SELECT MAX(IsDeleted) FROM Account]; }
  void m26() { Object x = [SELECT CALENDAR_YEAR(IsDeleted) FROM Account]; }
  void m27() { Object x = [SELECT HOUR_IN_DAY(IsDeleted) FROM Account]; }
  void m28() { Object x = [SELECT DAY_ONLY(IsDeleted) FROM Account]; }
  void m29() { Object x = [SELECT toLabel(IsDeleted) FROM Account]; }
  void m30() { Object x = [SELECT FORMAT(IsDeleted) FROM Account]; }
  void m31() { Object x = [SELECT convertCurrency(IsDeleted) FROM Account]; }
  void m32() { Object x = [SELECT CALENDAR_MONTH(IsDeleted) FROM Account GROUP BY CALENDAR_MONTH(IsDeleted)]; }
  void m33() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(IsDeleted) = 1]; }
  void m34() { Object x = [SELECT DAY_ONLY(IsDeleted) FROM Account GROUP BY DAY_ONLY(IsDeleted)]; }
  void m35() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(IsDeleted) = 1]; }
  void m36() { Object x = [SELECT IsDeleted FROM Account GROUP BY ROLLUP(IsDeleted)]; }
  void m37() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY Id HAVING MAX(IsDeleted) != null]; }
  void m38() { Object x = [SELECT Id FROM Account ORDER BY Industry]; }
  void m39() { Object x = [SELECT Industry FROM Account GROUP BY Industry]; }
  void m40() { Object x = [SELECT Industry FROM Account]; }
  void m41() { Object x = [SELECT COUNT(Industry) FROM Account]; }
  void m42() { Object x = [SELECT COUNT_DISTINCT(Industry) FROM Account]; }
  void m43() { Object x = [SELECT SUM(Industry) FROM Account]; }
  void m44() { Object x = [SELECT AVG(Industry) FROM Account]; }
  void m45() { Object x = [SELECT MIN(Industry) FROM Account]; }
  void m46() { Object x = [SELECT MAX(Industry) FROM Account]; }
  void m47() { Object x = [SELECT CALENDAR_YEAR(Industry) FROM Account]; }
  void m48() { Object x = [SELECT HOUR_IN_DAY(Industry) FROM Account]; }
  void m49() { Object x = [SELECT DAY_ONLY(Industry) FROM Account]; }
  void m50() { Object x = [SELECT toLabel(Industry) FROM Account]; }
  void m51() { Object x = [SELECT FORMAT(Industry) FROM Account]; }
  void m52() { Object x = [SELECT convertCurrency(Industry) FROM Account]; }
  void m53() { Object x = [SELECT CALENDAR_MONTH(Industry) FROM Account GROUP BY CALENDAR_MONTH(Industry)]; }
  void m54() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(Industry) = 1]; }
  void m55() { Object x = [SELECT DAY_ONLY(Industry) FROM Account GROUP BY DAY_ONLY(Industry)]; }
  void m56() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(Industry) = 1]; }
  void m57() { Object x = [SELECT Industry FROM Account GROUP BY ROLLUP(Industry)]; }
  void m58() { Object x = [SELECT Id FROM Account ORDER BY Website]; }
  void m59() { Object x = [SELECT Id FROM Account ORDER BY Website DESC NULLS LAST]; }
  void m60() { Object x = [SELECT Website FROM Account GROUP BY Website]; }
  void m61() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY Website]; }
  void m62() { Object x = [SELECT Website FROM Account]; }
  void m63() { Object x = [SELECT COUNT(Website) FROM Account]; }
  void m64() { Object x = [SELECT COUNT_DISTINCT(Website) FROM Account]; }
  void m65() { Object x = [SELECT SUM(Website) FROM Account]; }
  void m66() { Object x = [SELECT AVG(Website) FROM Account]; }
  void m67() { Object x = [SELECT MIN(Website) FROM Account]; }
  void m68() { Object x = [SELECT MAX(Website) FROM Account]; }
  void m69() { Object x = [SELECT CALENDAR_YEAR(Website) FROM Account]; }
  void m70() { Object x = [SELECT HOUR_IN_DAY(Website) FROM Account]; }
  void m71() { Object x = [SELECT DAY_ONLY(Website) FROM Account]; }
  void m72() { Object x = [SELECT toLabel(Website) FROM Account]; }
  void m73() { Object x = [SELECT FORMAT(Website) FROM Account]; }
  void m74() { Object x = [SELECT convertCurrency(Website) FROM Account]; }
  void m75() { Object x = [SELECT CALENDAR_MONTH(Website) FROM Account GROUP BY CALENDAR_MONTH(Website)]; }
  void m76() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(Website) = 1]; }
  void m77() { Object x = [SELECT DAY_ONLY(Website) FROM Account GROUP BY DAY_ONLY(Website)]; }
  void m78() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(Website) = 1]; }
  void m79() { Object x = [SELECT Website FROM Account GROUP BY ROLLUP(Website)]; }
  void m80() { Object x = [SELECT Id FROM Account ORDER BY BillingLatitude]; }
  void m81() { Object x = [SELECT BillingLatitude FROM Account GROUP BY BillingLatitude]; }
  void m82() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY BillingLatitude]; }
  void m83() { Object x = [SELECT BillingLatitude FROM Account]; }
  void m84() { Object x = [SELECT COUNT(BillingLatitude) FROM Account]; }
  void m85() { Object x = [SELECT COUNT_DISTINCT(BillingLatitude) FROM Account]; }
  void m86() { Object x = [SELECT SUM(BillingLatitude) FROM Account]; }
  void m87() { Object x = [SELECT AVG(BillingLatitude) FROM Account]; }
  void m88() { Object x = [SELECT MIN(BillingLatitude) FROM Account]; }
  void m89() { Object x = [SELECT MAX(BillingLatitude) FROM Account]; }
  void m90() { Object x = [SELECT CALENDAR_YEAR(BillingLatitude) FROM Account]; }
  void m91() { Object x = [SELECT HOUR_IN_DAY(BillingLatitude) FROM Account]; }
  void m92() { Object x = [SELECT DAY_ONLY(BillingLatitude) FROM Account]; }
  void m93() { Object x = [SELECT toLabel(BillingLatitude) FROM Account]; }
  void m94() { Object x = [SELECT FORMAT(BillingLatitude) FROM Account]; }
  void m95() { Object x = [SELECT convertCurrency(BillingLatitude) FROM Account]; }
  void m96() { Object x = [SELECT CALENDAR_MONTH(BillingLatitude) FROM Account GROUP BY CALENDAR_MONTH(BillingLatitude)]; }
  void m97() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(BillingLatitude) = 1]; }
  void m98() { Object x = [SELECT DAY_ONLY(BillingLatitude) FROM Account GROUP BY DAY_ONLY(BillingLatitude)]; }
  void m99() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(BillingLatitude) = 1]; }
  void m100() { Object x = [SELECT Id FROM Contact ORDER BY Birthdate]; }
  void m101() { Object x = [SELECT Birthdate FROM Contact GROUP BY Birthdate]; }
  void m102() { Object x = [SELECT Birthdate FROM Contact]; }
  void m103() { Object x = [SELECT COUNT(Birthdate) FROM Contact]; }
  void m104() { Object x = [SELECT COUNT_DISTINCT(Birthdate) FROM Contact]; }
  void m105() { Object x = [SELECT SUM(Birthdate) FROM Contact]; }
  void m106() { Object x = [SELECT AVG(Birthdate) FROM Contact]; }
  void m107() { Object x = [SELECT MIN(Birthdate) FROM Contact]; }
  void m108() { Object x = [SELECT MAX(Birthdate) FROM Contact]; }
  void m109() { Object x = [SELECT HOUR_IN_DAY(Birthdate) FROM Contact]; }
  void m110() { Object x = [SELECT DAY_ONLY(Birthdate) FROM Contact]; }
  void m111() { Object x = [SELECT toLabel(Birthdate) FROM Contact]; }
  void m112() { Object x = [SELECT FORMAT(Birthdate) FROM Contact]; }
  void m113() { Object x = [SELECT convertCurrency(Birthdate) FROM Contact]; }
  void m114() { Object x = [SELECT CALENDAR_MONTH(Birthdate) FROM Contact GROUP BY CALENDAR_MONTH(Birthdate)]; }
  void m115() { Object x = [SELECT DAY_ONLY(Birthdate) FROM Contact GROUP BY DAY_ONLY(Birthdate)]; }
  void m116() { Object x = [SELECT Id FROM Contact WHERE DAY_ONLY(Birthdate) = 1]; }
  void m117() { Object x = [SELECT Birthdate FROM Contact GROUP BY ROLLUP(Birthdate)]; }
  void m118() { Object x = [SELECT COUNT(Id) FROM Contact GROUP BY Id HAVING MAX(Birthdate) != null]; }
  void m119() { Object x = [SELECT Id FROM Contact ORDER BY Email]; }
  void m120() { Object x = [SELECT Id FROM Contact ORDER BY Email DESC NULLS LAST]; }
  void m121() { Object x = [SELECT Email FROM Contact GROUP BY Email]; }
  void m122() { Object x = [SELECT COUNT(Id) FROM Contact GROUP BY Email]; }
  void m123() { Object x = [SELECT Email FROM Contact]; }
  void m124() { Object x = [SELECT COUNT(Email) FROM Contact]; }
  void m125() { Object x = [SELECT COUNT_DISTINCT(Email) FROM Contact]; }
  void m126() { Object x = [SELECT SUM(Email) FROM Contact]; }
  void m127() { Object x = [SELECT AVG(Email) FROM Contact]; }
  void m128() { Object x = [SELECT MIN(Email) FROM Contact]; }
  void m129() { Object x = [SELECT MAX(Email) FROM Contact]; }
  void m130() { Object x = [SELECT CALENDAR_YEAR(Email) FROM Contact]; }
  void m131() { Object x = [SELECT HOUR_IN_DAY(Email) FROM Contact]; }
  void m132() { Object x = [SELECT DAY_ONLY(Email) FROM Contact]; }
  void m133() { Object x = [SELECT toLabel(Email) FROM Contact]; }
  void m134() { Object x = [SELECT FORMAT(Email) FROM Contact]; }
  void m135() { Object x = [SELECT convertCurrency(Email) FROM Contact]; }
  void m136() { Object x = [SELECT CALENDAR_MONTH(Email) FROM Contact GROUP BY CALENDAR_MONTH(Email)]; }
  void m137() { Object x = [SELECT Id FROM Contact WHERE CALENDAR_MONTH(Email) = 1]; }
  void m138() { Object x = [SELECT DAY_ONLY(Email) FROM Contact GROUP BY DAY_ONLY(Email)]; }
  void m139() { Object x = [SELECT Id FROM Contact WHERE DAY_ONLY(Email) = 1]; }
  void m140() { Object x = [SELECT Email FROM Contact GROUP BY ROLLUP(Email)]; }
  void m141() { Object x = [SELECT Id FROM Account ORDER BY BillingAddress]; }
  void m142() { Object x = [SELECT BillingAddress FROM Account GROUP BY BillingAddress]; }
  void m143() { Object x = [SELECT BillingAddress FROM Account]; }
  void m144() { Object x = [SELECT COUNT(BillingAddress) FROM Account]; }
  void m145() { Object x = [SELECT COUNT_DISTINCT(BillingAddress) FROM Account]; }
  void m146() { Object x = [SELECT SUM(BillingAddress) FROM Account]; }
  void m147() { Object x = [SELECT AVG(BillingAddress) FROM Account]; }
  void m148() { Object x = [SELECT MIN(BillingAddress) FROM Account]; }
  void m149() { Object x = [SELECT MAX(BillingAddress) FROM Account]; }
  void m150() { Object x = [SELECT CALENDAR_YEAR(BillingAddress) FROM Account]; }
  void m151() { Object x = [SELECT HOUR_IN_DAY(BillingAddress) FROM Account]; }
  void m152() { Object x = [SELECT DAY_ONLY(BillingAddress) FROM Account]; }
  void m153() { Object x = [SELECT toLabel(BillingAddress) FROM Account]; }
  void m154() { Object x = [SELECT FORMAT(BillingAddress) FROM Account]; }
  void m155() { Object x = [SELECT convertCurrency(BillingAddress) FROM Account]; }
  void m156() { Object x = [SELECT CALENDAR_MONTH(BillingAddress) FROM Account GROUP BY CALENDAR_MONTH(BillingAddress)]; }
  void m157() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(BillingAddress) = 1]; }
  void m158() { Object x = [SELECT DAY_ONLY(BillingAddress) FROM Account GROUP BY DAY_ONLY(BillingAddress)]; }
  void m159() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(BillingAddress) = 1]; }
  void m160() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY BillingAddress HAVING BillingAddress != null]; }
  void m161() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY Id HAVING MAX(BillingAddress) != null]; }
  void m162() { Object x = [SELECT Id FROM Account ORDER BY Phone]; }
  void m163() { Object x = [SELECT Id FROM Account ORDER BY Phone DESC NULLS LAST]; }
  void m164() { Object x = [SELECT Phone FROM Account GROUP BY Phone]; }
  void m165() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY Phone]; }
  void m166() { Object x = [SELECT Phone FROM Account]; }
  void m167() { Object x = [SELECT COUNT(Phone) FROM Account]; }
  void m168() { Object x = [SELECT COUNT_DISTINCT(Phone) FROM Account]; }
  void m169() { Object x = [SELECT SUM(Phone) FROM Account]; }
  void m170() { Object x = [SELECT AVG(Phone) FROM Account]; }
  void m171() { Object x = [SELECT MIN(Phone) FROM Account]; }
  void m172() { Object x = [SELECT MAX(Phone) FROM Account]; }
  void m173() { Object x = [SELECT CALENDAR_YEAR(Phone) FROM Account]; }
  void m174() { Object x = [SELECT HOUR_IN_DAY(Phone) FROM Account]; }
  void m175() { Object x = [SELECT DAY_ONLY(Phone) FROM Account]; }
  void m176() { Object x = [SELECT toLabel(Phone) FROM Account]; }
  void m177() { Object x = [SELECT FORMAT(Phone) FROM Account]; }
  void m178() { Object x = [SELECT convertCurrency(Phone) FROM Account]; }
  void m179() { Object x = [SELECT CALENDAR_MONTH(Phone) FROM Account GROUP BY CALENDAR_MONTH(Phone)]; }
  void m180() { Object x = [SELECT Id FROM Account WHERE CALENDAR_MONTH(Phone) = 1]; }
  void m181() { Object x = [SELECT DAY_ONLY(Phone) FROM Account GROUP BY DAY_ONLY(Phone)]; }
  void m182() { Object x = [SELECT Id FROM Account WHERE DAY_ONLY(Phone) = 1]; }
  void m183() { Object x = [SELECT Phone FROM Account GROUP BY ROLLUP(Phone)]; }
  void m184() { Object x = [SELECT Nope FROM Account]; }
  void m185() { Object x = [SELECT Id, Nope__c FROM Account]; }
  void m186() { Object x = [SELECT Id FROM Nope]; }
  void m187() { Object x = [SELECT Id FROM Nope__c]; }
  void m188() { Object x = [SELECT Nope__r.Name FROM Account]; }
  void m189() { Object x = [SELECT Nope.Name FROM Account]; }
  void m190() { Object x = [SELECT Account.Nope FROM Contact]; }
  void m191() { Object x = [SELECT Owner.Nope FROM Account]; }
  void m192() { Object x = [SELECT Id FROM Account WHERE Nope = 1]; }
  void m193() { Object x = [SELECT Id FROM Account WHERE Nope.Name = 'a']; }
  void m194() { Object x = [SELECT Id FROM Account ORDER BY Nope]; }
  void m195() { Object x = [SELECT Id FROM Account GROUP BY Nope]; }
  void m196() { Object x = [SELECT COUNT(Nope) FROM Account]; }
  void m197() { Object x = [SELECT MAX(Nope) FROM Account]; }
  void m198() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY Id HAVING COUNT(Nope) > 1]; }
  void m199() { Object x = [SELECT Id, (SELECT Id FROM Contacts) FROM Account]; }
}
// next class
public class Sb_Qa_Query_6C {
  void m0() { Object x = [SELECT Id, (SELECT Nope FROM Contacts) FROM Account]; }
  void m1() { Object x = [SELECT Id, (SELECT Id FROM Nopes) FROM Account]; }
  void m2() { Object x = [SELECT Id, (SELECT Id FROM Account) FROM Account]; }
  void m3() { Object x = [SELECT Id, (SELECT Id FROM Contacts WHERE Nope = 1) FROM Account]; }
  void m4() { Object x = [SELECT Id, (SELECT Id FROM Contacts ORDER BY Nope) FROM Account]; }
  void m5() { Object x = [SELECT Id, (SELECT Id, (SELECT Id FROM Nopes) FROM Contacts) FROM Account]; }
  void m6() { Object x = [SELECT Id FROM Account WHERE Id IN (SELECT Id FROM Account)]; }
  void m7() { Object x = [SELECT Id FROM Account WHERE Id IN (SELECT Nope FROM Account)]; }
  void m8() { Object x = [SELECT Id FROM Account WHERE Id IN (SELECT Id FROM Nope)]; }
  void m9() { Object x = [SELECT Id FROM Account WHERE Name IN (SELECT Id FROM Account)]; }
  void m10() { Object x = [SELECT Id FROM Account WHERE Id NOT IN (SELECT OwnerId FROM Account)]; }
  void m11() { Object x = [SELECT Id, Id FROM Account]; }
  void m12() { Object x = [SELECT Id a FROM Account]; }
  void m13() { Object x = [SELECT COUNT(Id) a, COUNT(OwnerId) a FROM Account]; }
  void m14() { Object x = [SELECT OwnerId o, COUNT(Id) FROM Account GROUP BY OwnerId]; }
  void m15() { Object x = [SELECT OwnerId, COUNT(Id) FROM Account]; }
  void m16() { Object x = [SELECT Id, COUNT(Id) FROM Account GROUP BY OwnerId]; }
  void m17() { Object x = [SELECT CreatedById FROM Account GROUP BY OwnerId]; }
  void m18() { Object x = [SELECT COUNT(Id) FROM Account LIMIT 1]; }
  void m19() { Object x = [SELECT COUNT() FROM Account LIMIT 1]; }
  void m20() { Object x = [SELECT COUNT() FROM Account ORDER BY Id]; }
  void m21() { Object x = [SELECT COUNT() FROM Account GROUP BY OwnerId]; }
  void m22() { Object x = [SELECT COUNT(Id) FROM Account ORDER BY Id]; }
  void m23() { Object x = [SELECT Id FROM Account ORDER BY COUNT(Id)]; }
  void m24() { Object x = [SELECT Id FROM Account WHERE COUNT(Id) > 1]; }
  void m25() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY OwnerId HAVING CreatedDate = TODAY]; }
  void m26() { Object x = [SELECT COUNT(Id) FROM Account GROUP BY OwnerId, CreatedById, Id, LastModifiedById]; }
  void m27() { Object x = [SELECT COUNT(Id), GROUPING(OwnerId) FROM Account GROUP BY ROLLUP(OwnerId)]; }
  void m28() { Object x = [SELECT GROUPING(OwnerId) FROM Account GROUP BY OwnerId]; }
  void m29() { Object x = [SELECT COUNT(Id) FROM Account FOR UPDATE]; }
  void m30() { Object x = [SELECT Id FROM Account ORDER BY Id FOR UPDATE]; }
  void m31() { Object x = [SELECT Id FROM Account FOR UPDATE]; }
  void m32() { Object x = [SELECT Id FROM Account LIMIT 1 FOR UPDATE]; }
  void m33() { Object x = [SELECT Id FROM Account FOR VIEW]; }
  void m34() { Object x = [SELECT Id FROM Account FOR REFERENCE]; }
  void m35() { Object x = [SELECT Id FROM Account WHERE Id != null WITH USER_MODE FOR UPDATE]; }
  void m36() { Object x = [SELECT Id FROM Account WITH USER_MODE]; }
  void m37() { Object x = [SELECT Id FROM Account WITH SYSTEM_MODE]; }
  void m38() { Object x = [SELECT Id FROM Account WITH SECURITY_ENFORCED]; }
  void m39() { Object x = [SELECT FIELDS(ALL) FROM Account]; }
  void m40() { Object x = [SELECT FIELDS(STANDARD) FROM Account]; }
  void m41() { Object x = [SELECT FIELDS(STANDARD), Id FROM Account]; }
  void m42() { Object x = [SELECT Id FROM Account ALL ROWS]; }
  void m43() { Object x = [SELECT Id FROM Account WHERE IsDeleted = true ALL ROWS]; }
  void m44() { Object x = [SELECT Id FROM Account LIMIT 1 ALL ROWS]; }
  void m45() { Object x = [SELECT Id FROM Account USING SCOPE Mine]; }
  void m46() { Object x = [SELECT Id FROM Account OFFSET 2001]; }
  void m47() { Object x = [SELECT Id FROM Account LIMIT 0]; }
  void m48() { Object x = [SELECT TYPEOF What WHEN Account THEN Id WHEN Opportunity THEN Name END FROM Task]; }
  void m49() { Object x = [SELECT TYPEOF What WHEN Account THEN Nope END FROM Task]; }
  void m50() { Object x = [SELECT TYPEOF What WHEN Nope THEN Id END FROM Task]; }
  void m51() { Object x = [SELECT TYPEOF What WHEN Account THEN Id ELSE Nope END FROM Task]; }
  void m52() { Object x = [SELECT TYPEOF Nope WHEN Account THEN Id END FROM Task]; }
  void m53() { Object x = [SELECT TYPEOF Owner WHEN User THEN Id END FROM Account]; }
  void m54() { Object x = [SELECT TYPEOF What WHEN User THEN Id END FROM Task]; }
  void m55() { Object x = [SELECT What.Name FROM Task]; }
  void m56() { Object x = [SELECT What.Type, What.Nope FROM Task]; }
  void m57() { Object x = [SELECT Id FROM Task WHERE What.Type = 'Account']; }
  void m58() { Object x = [SELECT Account.Name FROM Contact]; }
  void m59() { Object x = [SELECT Owner.Profile.Name FROM Account]; }
  void m60() { Object x = [SELECT Owner.Profile.CreatedBy.Profile.CreatedBy.Profile.Name FROM Account]; }
  void m61() { Object x = [SELECT Id FROM Account WHERE Owner.Nope = 'a']; }
  void m62() { Object x = [SELECT Id FROM Account ORDER BY Owner.Nope]; }
  void m63() { Object x = [SELECT Owner.Name FROM Account GROUP BY Owner.Name]; }
  void m64() { Object x = [SELECT Name FROM Account GROUP BY Owner.Name]; }
  void m65() { Object x = [SELECT Account.Id FROM Account]; }
  void m66() { Object x = [SELECT x.Id FROM Account x]; }
  void m67(Account p0) { Object x = [SELECT Id FROM Account WHERE Id = :p0.Id]; }
  void m68(Account p0) { Object x = [SELECT Id FROM Account WHERE Id = :p0.Nope]; }
  void m69() { Object x = [SELECT Id FROM Account WHERE Id = :nope]; }
  void m70(Account p0) { Object x = [SELECT Id FROM Account WHERE Name = :p0.size()]; }
  void m71() { Object x = [SELECT Id FROM Account WHERE Name = :('a' + 1)]; }
  void m72() { Object x = [SELECT Id FROM Account WHERE CreatedDate = :System.today()]; }
  void m73() { Object x = [SELECT Id FROM Account WHERE Name = :UserInfo.getUserId()]; }
  void m74() { Object x = [SELECT Id FROM Account WHERE Id = :UserInfo.getUserId()]; }
  void m75(String p0) { Object x = [SELECT Id FROM Account LIMIT :p0]; }
  void m76(String p0) { Object x = [SELECT Id FROM Account OFFSET :p0]; }
  void m77(String p0) { Object x = [SELECT Id FROM Account WHERE Id IN (:p0, :p0)]; }
  void m78(Integer p0) { Object x = [SELECT Id FROM Account LIMIT :p0]; }
  void m79(Integer p0) { Object x = [SELECT Id FROM Account OFFSET :p0]; }
  void m80() { Object x = [SELECT Id FROM Account LIMIT :null]; }
  void m81() { Object x = [SELECT Id FROM Account OFFSET :null]; }
  void m82() { Object x = [SELECT Id FROM Account WHERE Id IN (:null, :null)]; }
  void m83(Version p0) { Object x = [SELECT Id FROM Account WHERE Id IN (:p0, :p0)]; }
  void m84(Version p0) { Object x = [SELECT COUNT(Id) FROM Account GROUP BY OwnerId HAVING COUNT(Id) > :p0]; }
  void m85() { Account x = [SELECT Id FROM Account]; }
  void m86(Account p0) { p0 = [SELECT Id FROM Account]; }
  void m87() { for (Account x : [SELECT Id FROM Account]) {} }
  void m88() { Contact x = [SELECT Id FROM Account]; }
  void m89() { for (Contact x : [SELECT Id FROM Account]) {} }
  void m90() { SObject x = [SELECT Id FROM Account]; }
  void m91() { for (SObject x : [SELECT Id FROM Account]) {} }
  void m92() { AggregateResult x = [SELECT Id FROM Account]; }
  void m93() { Integer x = [SELECT Id FROM Account]; }
  void m94() { Long x = [SELECT Id FROM Account]; }
  void m95() { Decimal x = [SELECT Id FROM Account]; }
  void m96() { Double x = [SELECT Id FROM Account]; }
  void m97() { String x = [SELECT Id FROM Account]; }
  void m98() { Id x = [SELECT Id FROM Account]; }
  void m99() { Boolean x = [SELECT Id FROM Account]; }
  void m100() { List<Account> x = [SELECT Id FROM Account]; }
  void m101() { for (List<Account> x : [SELECT Id FROM Account]) {} }
  void m102() { List<Contact> x = [SELECT Id FROM Account]; }
  void m103() { List<SObject> x = [SELECT Id FROM Account]; }
  void m104() { for (List<SObject> x : [SELECT Id FROM Account]) {} }
  void m105() { List<AggregateResult> x = [SELECT Id FROM Account]; }
  void m106() { List<Object> x = [SELECT Id FROM Account]; }
  void m107() { List<Integer> x = [SELECT Id FROM Account]; }
  void m108() { List<String> x = [SELECT Id FROM Account]; }
  void m109() { List<Id> x = [SELECT Id FROM Account]; }
  void m110() { Set<Account> x = [SELECT Id FROM Account]; }
  void m111() { Map<Id, Account> x = [SELECT Id FROM Account]; }
  void m112() { Account[] x = [SELECT Id FROM Account]; }
  void m113() { for (Account[] x : [SELECT Id FROM Account]) {} }
  void m114() { Iterable<Account> x = [SELECT Id FROM Account]; }
  void m115() { List<List<SObject>> x = [SELECT Id FROM Account]; }
  void m116() { List<List<Account>> x = [SELECT Id FROM Account]; }
  void m117() { Version x = [SELECT Id FROM Account]; }
  void m118() { List<Version> x = [SELECT Id FROM Account]; }
  void m119() { Iterator<Account> x = [SELECT Id FROM Account]; }
  void m120() { Account x = [SELECT COUNT() FROM Account]; }
  void m121() { for (Account x : [SELECT COUNT() FROM Account]) {} }
  void m122() { Contact x = [SELECT COUNT() FROM Account]; }
  void m123() { SObject x = [SELECT COUNT() FROM Account]; }
  void m124() { AggregateResult x = [SELECT COUNT() FROM Account]; }
  void m125() { Object x = [SELECT COUNT() FROM Account]; }
  void m126(Object p0) { p0 = [SELECT COUNT() FROM Account]; }
  void m127() { Integer x = [SELECT COUNT() FROM Account]; }
  void m128() { Long x = [SELECT COUNT() FROM Account]; }
  void m129() { Decimal x = [SELECT COUNT() FROM Account]; }
  void m130() { Double x = [SELECT COUNT() FROM Account]; }
  void m131() { String x = [SELECT COUNT() FROM Account]; }
  void m132() { Id x = [SELECT COUNT() FROM Account]; }
  void m133() { Boolean x = [SELECT COUNT() FROM Account]; }
  void m134() { List<Account> x = [SELECT COUNT() FROM Account]; }
  void m135() { List<Contact> x = [SELECT COUNT() FROM Account]; }
  void m136() { List<SObject> x = [SELECT COUNT() FROM Account]; }
  void m137() { List<AggregateResult> x = [SELECT COUNT() FROM Account]; }
  void m138() { List<Object> x = [SELECT COUNT() FROM Account]; }
  void m139() { List<Integer> x = [SELECT COUNT() FROM Account]; }
  void m140() { List<String> x = [SELECT COUNT() FROM Account]; }
  void m141() { List<Id> x = [SELECT COUNT() FROM Account]; }
  void m142() { Set<Account> x = [SELECT COUNT() FROM Account]; }
  void m143() { Map<Id, Account> x = [SELECT COUNT() FROM Account]; }
  void m144() { Iterable<Account> x = [SELECT COUNT() FROM Account]; }
  void m145() { List<List<SObject>> x = [SELECT COUNT() FROM Account]; }
  void m146() { List<List<Account>> x = [SELECT COUNT() FROM Account]; }
  void m147() { Version x = [SELECT COUNT() FROM Account]; }
  void m148() { List<Version> x = [SELECT COUNT() FROM Account]; }
  void m149() { Iterator<Account> x = [SELECT COUNT() FROM Account]; }
  void m150() { Account x = [SELECT COUNT(Id) FROM Account]; }
  void m151() { Contact x = [SELECT COUNT(Id) FROM Account]; }
  void m152() { SObject x = [SELECT COUNT(Id) FROM Account]; }
  void m153(SObject p0) { p0 = [SELECT COUNT(Id) FROM Account]; }
  void m154() { for (SObject x : [SELECT COUNT(Id) FROM Account]) {} }
  void m155() { AggregateResult x = [SELECT COUNT(Id) FROM Account]; }
  void m156() { for (AggregateResult x : [SELECT COUNT(Id) FROM Account]) {} }
  void m157() { Integer x = [SELECT COUNT(Id) FROM Account]; }
  void m158() { Long x = [SELECT COUNT(Id) FROM Account]; }
  void m159() { Decimal x = [SELECT COUNT(Id) FROM Account]; }
  void m160() { Double x = [SELECT COUNT(Id) FROM Account]; }
  void m161() { String x = [SELECT COUNT(Id) FROM Account]; }
  void m162() { Id x = [SELECT COUNT(Id) FROM Account]; }
  void m163() { Boolean x = [SELECT COUNT(Id) FROM Account]; }
  void m164() { List<Account> x = [SELECT COUNT(Id) FROM Account]; }
  void m165() { List<Contact> x = [SELECT COUNT(Id) FROM Account]; }
  void m166() { List<SObject> x = [SELECT COUNT(Id) FROM Account]; }
  void m167() { for (List<SObject> x : [SELECT COUNT(Id) FROM Account]) {} }
  void m168() { List<AggregateResult> x = [SELECT COUNT(Id) FROM Account]; }
  void m169() { for (List<AggregateResult> x : [SELECT COUNT(Id) FROM Account]) {} }
  void m170() { List<Object> x = [SELECT COUNT(Id) FROM Account]; }
  void m171() { List<Integer> x = [SELECT COUNT(Id) FROM Account]; }
  void m172() { List<String> x = [SELECT COUNT(Id) FROM Account]; }
  void m173() { List<Id> x = [SELECT COUNT(Id) FROM Account]; }
  void m174() { Set<Account> x = [SELECT COUNT(Id) FROM Account]; }
  void m175() { Map<Id, Account> x = [SELECT COUNT(Id) FROM Account]; }
  void m176() { Iterable<Account> x = [SELECT COUNT(Id) FROM Account]; }
  void m177() { List<List<SObject>> x = [SELECT COUNT(Id) FROM Account]; }
  void m178() { List<List<Account>> x = [SELECT COUNT(Id) FROM Account]; }
  void m179() { Version x = [SELECT COUNT(Id) FROM Account]; }
  void m180() { List<Version> x = [SELECT COUNT(Id) FROM Account]; }
  void m181() { Iterator<Account> x = [SELECT COUNT(Id) FROM Account]; }
  void m182() { SObject x = [SELECT OwnerId, COUNT(Id) FROM Account GROUP BY OwnerId]; }
  void m183(SObject p0) { p0 = [SELECT OwnerId, COUNT(Id) FROM Account GROUP BY OwnerId]; }
  void m184() { for (SObject x : [SELECT OwnerId, COUNT(Id) FROM Account GROUP BY OwnerId]) {} }
  void m185() { AggregateResult x = [SELECT OwnerId, COUNT(Id) FROM Account GROUP BY OwnerId]; }
  void m186() { for (AggregateResult x : [SELECT OwnerId, COUNT(Id) FROM Account GROUP BY OwnerId]) {} }
  void m187() { Object x = [SELECT OwnerId, COUNT(Id) FROM Account GROUP BY OwnerId]; }
  void m188() { List<SObject> x = [SELECT OwnerId, COUNT(Id) FROM Account GROUP BY OwnerId]; }
  void m189() { for (List<SObject> x : [SELECT OwnerId, COUNT(Id) FROM Account GROUP BY OwnerId]) {} }
  void m190() { List<AggregateResult> x = [SELECT OwnerId, COUNT(Id) FROM Account GROUP BY OwnerId]; }
  void m191() { for (List<AggregateResult> x : [SELECT OwnerId, COUNT(Id) FROM Account GROUP BY OwnerId]) {} }
  void m192() { List<Object> x = [SELECT OwnerId, COUNT(Id) FROM Account GROUP BY OwnerId]; }
  void m193() { SObject x = [SELECT OwnerId FROM Account GROUP BY OwnerId]; }
  void m194(SObject p0) { p0 = [SELECT OwnerId FROM Account GROUP BY OwnerId]; }
  void m195() { for (SObject x : [SELECT OwnerId FROM Account GROUP BY OwnerId]) {} }
  void m196() { AggregateResult x = [SELECT OwnerId FROM Account GROUP BY OwnerId]; }
  void m197() { for (AggregateResult x : [SELECT OwnerId FROM Account GROUP BY OwnerId]) {} }
  void m198() { List<SObject> x = [SELECT OwnerId FROM Account GROUP BY OwnerId]; }
  void m199() { for (List<SObject> x : [SELECT OwnerId FROM Account GROUP BY OwnerId]) {} }
}
// next class
public class Sb_Qa_Query_7C {
  void m0() { List<AggregateResult> x = [SELECT OwnerId FROM Account GROUP BY OwnerId]; }
  void m1() { List<Object> x = [SELECT OwnerId FROM Account GROUP BY OwnerId]; }
  void m2() { SObject x = [SELECT MAX(CreatedDate) d FROM Account]; }
  void m3(SObject p0) { p0 = [SELECT MAX(CreatedDate) d FROM Account]; }
  void m4() { for (SObject x : [SELECT MAX(CreatedDate) d FROM Account]) {} }
  void m5() { AggregateResult x = [SELECT MAX(CreatedDate) d FROM Account]; }
  void m6() { for (AggregateResult x : [SELECT MAX(CreatedDate) d FROM Account]) {} }
  void m7() { Object x = [SELECT MAX(CreatedDate) d FROM Account]; }
  void m8() { List<SObject> x = [SELECT MAX(CreatedDate) d FROM Account]; }
  void m9() { for (List<SObject> x : [SELECT MAX(CreatedDate) d FROM Account]) {} }
  void m10() { List<AggregateResult> x = [SELECT MAX(CreatedDate) d FROM Account]; }
  void m11() { for (List<AggregateResult> x : [SELECT MAX(CreatedDate) d FROM Account]) {} }
  void m12() { List<Object> x = [SELECT MAX(CreatedDate) d FROM Account]; }
  void m13() { Account x = [SELECT Id FROM Account LIMIT 1]; }
  void m14(Account p0) { p0 = [SELECT Id FROM Account LIMIT 1]; }
  void m15() { for (Account x : [SELECT Id FROM Account LIMIT 1]) {} }
  void m16() { SObject x = [SELECT Id FROM Account LIMIT 1]; }
  void m17() { for (SObject x : [SELECT Id FROM Account LIMIT 1]) {} }
  void m18() { Object x = [SELECT Id FROM Account LIMIT 1]; }
  void m19() { List<Account> x = [SELECT Id FROM Account LIMIT 1]; }
  void m20() { for (List<Account> x : [SELECT Id FROM Account LIMIT 1]) {} }
  void m21() { List<SObject> x = [SELECT Id FROM Account LIMIT 1]; }
  void m22() { for (List<SObject> x : [SELECT Id FROM Account LIMIT 1]) {} }
  void m23() { List<Object> x = [SELECT Id FROM Account LIMIT 1]; }
  void m24() { Account[] x = [SELECT Id FROM Account LIMIT 1]; }
  void m25() { for (Account[] x : [SELECT Id FROM Account LIMIT 1]) {} }
  void m26() { Iterable<Account> x = [SELECT Id FROM Account LIMIT 1]; }
  void m27() { Account x = [SELECT Id, Owner.Name FROM Account]; }
  void m28(Account p0) { p0 = [SELECT Id, Owner.Name FROM Account]; }
  void m29() { for (Account x : [SELECT Id, Owner.Name FROM Account]) {} }
  void m30() { SObject x = [SELECT Id, Owner.Name FROM Account]; }
  void m31() { for (SObject x : [SELECT Id, Owner.Name FROM Account]) {} }
  void m32() { Object x = [SELECT Id, Owner.Name FROM Account]; }
  void m33() { List<Account> x = [SELECT Id, Owner.Name FROM Account]; }
  void m34() { for (List<Account> x : [SELECT Id, Owner.Name FROM Account]) {} }
  void m35() { List<SObject> x = [SELECT Id, Owner.Name FROM Account]; }
  void m36() { for (List<SObject> x : [SELECT Id, Owner.Name FROM Account]) {} }
  void m37() { List<Object> x = [SELECT Id, Owner.Name FROM Account]; }
  void m38() { Account[] x = [SELECT Id, Owner.Name FROM Account]; }
  void m39() { for (Account[] x : [SELECT Id, Owner.Name FROM Account]) {} }
  void m40() { Iterable<Account> x = [SELECT Id, Owner.Name FROM Account]; }
  void m41() { Account x = [FIND 'abc' RETURNING Account]; }
  void m42() { for (Account x : [FIND 'abc' RETURNING Account]) {} }
  void m43() { Contact x = [FIND 'abc' RETURNING Account]; }
  void m44() { for (Contact x : [FIND 'abc' RETURNING Account]) {} }
  void m45() { SObject x = [FIND 'abc' RETURNING Account]; }
  void m46() { for (SObject x : [FIND 'abc' RETURNING Account]) {} }
  void m47() { AggregateResult x = [FIND 'abc' RETURNING Account]; }
  void m48() { for (AggregateResult x : [FIND 'abc' RETURNING Account]) {} }
  void m49() { Object x = [FIND 'abc' RETURNING Account]; }
  void m50(Object p0) { p0 = [FIND 'abc' RETURNING Account]; }
  void m51() { for (Object x : [FIND 'abc' RETURNING Account]) {} }
  void m52() { Integer x = [FIND 'abc' RETURNING Account]; }
  void m53() { for (Integer x : [FIND 'abc' RETURNING Account]) {} }
  void m54() { Long x = [FIND 'abc' RETURNING Account]; }
  void m55() { for (Long x : [FIND 'abc' RETURNING Account]) {} }
  void m56() { Decimal x = [FIND 'abc' RETURNING Account]; }
  void m57() { for (Decimal x : [FIND 'abc' RETURNING Account]) {} }
  void m58() { Double x = [FIND 'abc' RETURNING Account]; }
  void m59() { for (Double x : [FIND 'abc' RETURNING Account]) {} }
  void m60() { String x = [FIND 'abc' RETURNING Account]; }
  void m61() { for (String x : [FIND 'abc' RETURNING Account]) {} }
  void m62() { Id x = [FIND 'abc' RETURNING Account]; }
  void m63() { for (Id x : [FIND 'abc' RETURNING Account]) {} }
  void m64() { Boolean x = [FIND 'abc' RETURNING Account]; }
  void m65() { for (Boolean x : [FIND 'abc' RETURNING Account]) {} }
  void m66() { List<Account> x = [FIND 'abc' RETURNING Account]; }
  void m67() { for (List<Account> x : [FIND 'abc' RETURNING Account]) {} }
  void m68() { List<Contact> x = [FIND 'abc' RETURNING Account]; }
  void m69() { List<SObject> x = [FIND 'abc' RETURNING Account]; }
  void m70() { for (List<SObject> x : [FIND 'abc' RETURNING Account]) {} }
  void m71() { List<AggregateResult> x = [FIND 'abc' RETURNING Account]; }
  void m72() { for (List<AggregateResult> x : [FIND 'abc' RETURNING Account]) {} }
  void m73() { List<Object> x = [FIND 'abc' RETURNING Account]; }
  void m74() { for (List<Object> x : [FIND 'abc' RETURNING Account]) {} }
  void m75() { List<Integer> x = [FIND 'abc' RETURNING Account]; }
  void m76() { for (List<Integer> x : [FIND 'abc' RETURNING Account]) {} }
  void m77() { List<String> x = [FIND 'abc' RETURNING Account]; }
  void m78() { for (List<String> x : [FIND 'abc' RETURNING Account]) {} }
  void m79() { List<Id> x = [FIND 'abc' RETURNING Account]; }
  void m80() { for (List<Id> x : [FIND 'abc' RETURNING Account]) {} }
  void m81() { Set<Account> x = [FIND 'abc' RETURNING Account]; }
  void m82() { for (Set<Account> x : [FIND 'abc' RETURNING Account]) {} }
  void m83() { Map<Id, Account> x = [FIND 'abc' RETURNING Account]; }
  void m84() { for (Map<Id, Account> x : [FIND 'abc' RETURNING Account]) {} }
  void m85() { for (Account[] x : [FIND 'abc' RETURNING Account]) {} }
  void m86() { Iterable<Account> x = [FIND 'abc' RETURNING Account]; }
  void m87() { for (Iterable<Account> x : [FIND 'abc' RETURNING Account]) {} }
  void m88() { List<List<SObject>> x = [FIND 'abc' RETURNING Account]; }
  void m89() { for (List<List<SObject>> x : [FIND 'abc' RETURNING Account]) {} }
  void m90() { List<List<Account>> x = [FIND 'abc' RETURNING Account]; }
  void m91() { for (List<List<Account>> x : [FIND 'abc' RETURNING Account]) {} }
  void m92() { Version x = [FIND 'abc' RETURNING Account]; }
  void m93() { for (Version x : [FIND 'abc' RETURNING Account]) {} }
  void m94() { List<Version> x = [FIND 'abc' RETURNING Account]; }
  void m95() { for (List<Version> x : [FIND 'abc' RETURNING Account]) {} }
  void m96() { Iterator<Account> x = [FIND 'abc' RETURNING Account]; }
  void m97() { for (Iterator<Account> x : [FIND 'abc' RETURNING Account]) {} }
  void m98(Account p0) { for (Account x : p0) {} }
  void m99(SObject p0) { for (Account x : p0) {} }
  void m100(List<Account> p0) { for (Account x : p0) {} }
  void m101(List<SObject> p0) { for (Account x : p0) {} }
  void m102(List<Object> p0) { for (Account x : p0) {} }
  void m103(Map<Id, Account> p0) { for (Account x : p0) {} }
  void m104(String p0) { for (Account x : p0) {} }
  void m105(Iterator<Account> p0) { for (Account x : p0) {} }
  void m106(Object p0) { for (Account x : p0) {} }
  void m107(List<AggregateResult> p0) { for (Account x : p0) {} }
  void m108(List<List<Account>> p0) { for (Account x : p0) {} }
  void m109(List<Account> p0) { for (Contact x : p0) {} }
  void m110(List<SObject> p0) { for (Contact x : p0) {} }
  void m111(List<Object> p0) { for (Contact x : p0) {} }
  void m112(List<AggregateResult> p0) { for (Contact x : p0) {} }
  void m113(List<List<Account>> p0) { for (Contact x : p0) {} }
  void m114(List<Account> p0) { for (SObject x : p0) {} }
  void m115(List<Object> p0) { for (SObject x : p0) {} }
  void m116(List<List<Account>> p0) { for (SObject x : p0) {} }
  void m117(List<Account> p0) { for (AggregateResult x : p0) {} }
  void m118(List<SObject> p0) { for (AggregateResult x : p0) {} }
  void m119(List<Object> p0) { for (AggregateResult x : p0) {} }
  void m120(List<AggregateResult> p0) { for (AggregateResult x : p0) {} }
  void m121(List<List<Account>> p0) { for (AggregateResult x : p0) {} }
  void m122(List<Account> p0) { for (Object x : p0) {} }
  void m123(List<Account> p0) { for (Integer x : p0) {} }
  void m124(List<SObject> p0) { for (Integer x : p0) {} }
  void m125(List<Object> p0) { for (Integer x : p0) {} }
  void m126(List<AggregateResult> p0) { for (Integer x : p0) {} }
  void m127(List<List<Account>> p0) { for (Integer x : p0) {} }
  void m128(List<Account> p0) { for (Long x : p0) {} }
  void m129(List<SObject> p0) { for (Long x : p0) {} }
  void m130(List<Object> p0) { for (Long x : p0) {} }
  void m131(List<AggregateResult> p0) { for (Long x : p0) {} }
  void m132(List<List<Account>> p0) { for (Long x : p0) {} }
  void m133(List<Account> p0) { for (Decimal x : p0) {} }
  void m134(List<SObject> p0) { for (Decimal x : p0) {} }
  void m135(List<Object> p0) { for (Decimal x : p0) {} }
  void m136(List<AggregateResult> p0) { for (Decimal x : p0) {} }
  void m137(List<List<Account>> p0) { for (Decimal x : p0) {} }
  void m138(List<Account> p0) { for (Double x : p0) {} }
  void m139(List<SObject> p0) { for (Double x : p0) {} }
  void m140(List<Object> p0) { for (Double x : p0) {} }
  void m141(List<AggregateResult> p0) { for (Double x : p0) {} }
  void m142(List<List<Account>> p0) { for (Double x : p0) {} }
  void m143(List<Account> p0) { for (String x : p0) {} }
  void m144(List<SObject> p0) { for (String x : p0) {} }
  void m145(List<Object> p0) { for (String x : p0) {} }
  void m146(List<AggregateResult> p0) { for (String x : p0) {} }
  void m147(List<List<Account>> p0) { for (String x : p0) {} }
  void m148(List<Account> p0) { for (Id x : p0) {} }
  void m149(List<SObject> p0) { for (Id x : p0) {} }
  void m150(List<Object> p0) { for (Id x : p0) {} }
  void m151(List<AggregateResult> p0) { for (Id x : p0) {} }
  void m152(List<List<Account>> p0) { for (Id x : p0) {} }
  void m153(List<Account> p0) { for (Boolean x : p0) {} }
  void m154(List<SObject> p0) { for (Boolean x : p0) {} }
  void m155(List<Object> p0) { for (Boolean x : p0) {} }
  void m156(List<AggregateResult> p0) { for (Boolean x : p0) {} }
  void m157(List<List<Account>> p0) { for (Boolean x : p0) {} }
  void m158(List<Account> p0) { for (List<Account> x : p0) {} }
  void m159(List<SObject> p0) { for (List<Account> x : p0) {} }
  void m160(List<Object> p0) { for (List<Account> x : p0) {} }
  void m161(List<AggregateResult> p0) { for (List<Account> x : p0) {} }
  void m162(List<List<Account>> p0) { for (List<Account> x : p0) {} }
  void m163(List<Account> p0) { for (List<Contact> x : p0) {} }
  void m164(List<SObject> p0) { for (List<Contact> x : p0) {} }
  void m165(List<Object> p0) { for (List<Contact> x : p0) {} }
  void m166(List<AggregateResult> p0) { for (List<Contact> x : p0) {} }
  void m167(List<List<Account>> p0) { for (List<Contact> x : p0) {} }
  void m168(List<Account> p0) { for (List<SObject> x : p0) {} }
  void m169(List<SObject> p0) { for (List<SObject> x : p0) {} }
  void m170(List<Object> p0) { for (List<SObject> x : p0) {} }
  void m171(List<AggregateResult> p0) { for (List<SObject> x : p0) {} }
  void m172(List<List<Account>> p0) { for (List<SObject> x : p0) {} }
  void m173(List<Account> p0) { for (List<AggregateResult> x : p0) {} }
  void m174(List<SObject> p0) { for (List<AggregateResult> x : p0) {} }
  void m175(List<Object> p0) { for (List<AggregateResult> x : p0) {} }
  void m176(List<AggregateResult> p0) { for (List<AggregateResult> x : p0) {} }
  void m177(List<List<Account>> p0) { for (List<AggregateResult> x : p0) {} }
  void m178(List<Account> p0) { for (List<Object> x : p0) {} }
  void m179(List<SObject> p0) { for (List<Object> x : p0) {} }
  void m180(List<Object> p0) { for (List<Object> x : p0) {} }
  void m181(List<AggregateResult> p0) { for (List<Object> x : p0) {} }
  void m182(List<List<Account>> p0) { for (List<Object> x : p0) {} }
  void m183(List<Account> p0) { for (List<Integer> x : p0) {} }
  void m184(List<SObject> p0) { for (List<Integer> x : p0) {} }
  void m185(List<Object> p0) { for (List<Integer> x : p0) {} }
  void m186(List<AggregateResult> p0) { for (List<Integer> x : p0) {} }
  void m187(List<List<Account>> p0) { for (List<Integer> x : p0) {} }
  void m188(List<Account> p0) { for (List<String> x : p0) {} }
  void m189(List<SObject> p0) { for (List<String> x : p0) {} }
  void m190(List<Object> p0) { for (List<String> x : p0) {} }
  void m191(List<AggregateResult> p0) { for (List<String> x : p0) {} }
  void m192(List<List<Account>> p0) { for (List<String> x : p0) {} }
  void m193(List<Account> p0) { for (List<Id> x : p0) {} }
  void m194(List<SObject> p0) { for (List<Id> x : p0) {} }
  void m195(List<Object> p0) { for (List<Id> x : p0) {} }
  void m196(List<AggregateResult> p0) { for (List<Id> x : p0) {} }
  void m197(List<List<Account>> p0) { for (List<Id> x : p0) {} }
  void m198(List<Account> p0) { for (Set<Account> x : p0) {} }
  void m199(List<SObject> p0) { for (Set<Account> x : p0) {} }
}
// next class
public class Sb_Qa_Query_8C {
  void m0(List<Object> p0) { for (Set<Account> x : p0) {} }
  void m1(List<AggregateResult> p0) { for (Set<Account> x : p0) {} }
  void m2(List<List<Account>> p0) { for (Set<Account> x : p0) {} }
  void m3(List<Account> p0) { for (Map<Id, Account> x : p0) {} }
  void m4(List<SObject> p0) { for (Map<Id, Account> x : p0) {} }
  void m5(List<Object> p0) { for (Map<Id, Account> x : p0) {} }
  void m6(List<AggregateResult> p0) { for (Map<Id, Account> x : p0) {} }
  void m7(List<List<Account>> p0) { for (Map<Id, Account> x : p0) {} }
  void m8(List<List<Account>> p0) { for (Account[] x : p0) {} }
  void m9(List<Account> p0) { for (Iterable<Account> x : p0) {} }
  void m10(List<SObject> p0) { for (Iterable<Account> x : p0) {} }
  void m11(List<Object> p0) { for (Iterable<Account> x : p0) {} }
  void m12(List<AggregateResult> p0) { for (Iterable<Account> x : p0) {} }
  void m13(List<List<Account>> p0) { for (Iterable<Account> x : p0) {} }
  void m14(List<Account> p0) { for (List<List<SObject>> x : p0) {} }
  void m15(List<SObject> p0) { for (List<List<SObject>> x : p0) {} }
  void m16(List<Object> p0) { for (List<List<SObject>> x : p0) {} }
  void m17(List<AggregateResult> p0) { for (List<List<SObject>> x : p0) {} }
  void m18(List<List<Account>> p0) { for (List<List<SObject>> x : p0) {} }
  void m19(List<Account> p0) { for (List<List<Account>> x : p0) {} }
  void m20(List<SObject> p0) { for (List<List<Account>> x : p0) {} }
  void m21(List<Object> p0) { for (List<List<Account>> x : p0) {} }
  void m22(List<AggregateResult> p0) { for (List<List<Account>> x : p0) {} }
  void m23(List<List<Account>> p0) { for (List<List<Account>> x : p0) {} }
  void m24(List<Account> p0) { for (Version x : p0) {} }
  void m25(List<SObject> p0) { for (Version x : p0) {} }
  void m26(List<Object> p0) { for (Version x : p0) {} }
  void m27(List<AggregateResult> p0) { for (Version x : p0) {} }
  void m28(List<List<Account>> p0) { for (Version x : p0) {} }
  void m29(List<Account> p0) { for (List<Version> x : p0) {} }
  void m30(List<SObject> p0) { for (List<Version> x : p0) {} }
  void m31(List<Object> p0) { for (List<Version> x : p0) {} }
  void m32(List<AggregateResult> p0) { for (List<Version> x : p0) {} }
  void m33(List<List<Account>> p0) { for (List<Version> x : p0) {} }
  void m34(List<Account> p0) { for (Iterator<Account> x : p0) {} }
  void m35(List<SObject> p0) { for (Iterator<Account> x : p0) {} }
  void m36(List<Object> p0) { for (Iterator<Account> x : p0) {} }
  void m37(List<AggregateResult> p0) { for (Iterator<Account> x : p0) {} }
  void m38(List<List<Account>> p0) { for (Iterator<Account> x : p0) {} }
  void m39() { Object x = [FIND 'abc']; }
  void m40() { Object x = [FIND 'abc' RETURNING Account(Id, Name), Contact]; }
  void m41() { List<List<SObject>> x = [FIND 'abc' RETURNING Account(Id, Name), Contact]; }
  void m42() { Object x = [FIND 'abc' RETURNING Nope]; }
  void m43() { Object x = [FIND 'abc' RETURNING Account(Nope)]; }
  void m44() { Object x = [FIND 'abc' RETURNING Account(Id WHERE Nope = 1)]; }
  void m45() { Object x = [FIND 'abc' RETURNING Account(Id ORDER BY Nope)]; }
  void m46() { Object x = [FIND 'abc' RETURNING Account(Id LIMIT 1 OFFSET 1)]; }
  void m47() { List<List<SObject>> x = [FIND 'abc' RETURNING Account(Id LIMIT 1 OFFSET 1)]; }
  void m48() { Object x = [FIND 'abc' RETURNING Account(Id WHERE CreatedDate = 1)]; }
  void m49() { Object x = [FIND 'abc' RETURNING Account(Id WHERE CreatedDate = TODAY)]; }
  void m50() { Object x = [FIND 'abc' RETURNING Account(Id ORDER BY Description)]; }
  void m51() { Object x = [FIND 'abc' RETURNING Account(Id), Account(Id)]; }
  void m52() { List<List<SObject>> x = [FIND 'abc' RETURNING Account(Id), Account(Id)]; }
  void m53() { Object x = [FIND 'abc' IN NAME FIELDS RETURNING Account]; }
  void m54() { List<List<SObject>> x = [FIND 'abc' IN NAME FIELDS RETURNING Account]; }
  void m55() { Object x = [FIND 'abc' RETURNING Account LIMIT 1]; }
  void m56() { List<List<SObject>> x = [FIND 'abc' RETURNING Account LIMIT 1]; }
  void m57() { Object x = [FIND 'abc' RETURNING Account(Id) WITH USER_MODE]; }
  void m58() { Object x = [FIND 'abc' RETURNING Account(Id) WITH SYSTEM_MODE]; }
  void m59() { Object x = [FIND 'abc' RETURNING Task]; }
  void m60() { List<List<SObject>> x = [FIND 'abc' RETURNING Task]; }
  void m61() { Object x = [FIND 'abc' RETURNING Account(Owner.Name)]; }
  void m62() { List<List<SObject>> x = [FIND 'abc' RETURNING Account(Owner.Name)]; }
  void m63() { Object x = [FIND 'abc' RETURNING Account(Owner.Nope)]; }
  void m64(String p0) { Object x = [FIND 'abc' RETURNING Account LIMIT :p0]; }
  void m65(String p0) { Object x = [FIND 'abc' RETURNING Account(Id WHERE Name = :p0)]; }
  void m66(Integer p0) { Object x = [FIND :p0 RETURNING Account]; }
  void m67(Integer p0) { Object x = [FIND 'abc' RETURNING Account(Id LIMIT :p0)]; }
  void m68(Integer p0) { Object x = [FIND 'abc' RETURNING Account LIMIT :p0]; }
  void m69(List<String> p0) { Object x = [FIND 'abc' RETURNING Account(Id WHERE Id IN :p0)]; }
  void m70() { Object x = [FIND :null RETURNING Account]; }
  void m71() { Object x = [FIND 'abc' RETURNING Account(Id LIMIT :null)]; }
  void m72() { Object x = [FIND 'abc' RETURNING Account LIMIT :null]; }
  void m73() { Object x = [FIND 'abc' RETURNING Account(Id WHERE Id IN :null)]; }
}
