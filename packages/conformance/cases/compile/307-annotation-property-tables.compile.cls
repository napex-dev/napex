// helper
@IsTest public class Sb_AP0 {}
// next class
@IsTest(nope=true) public class Sb_AP1 {}
// next class
@IsTest(SeeAllData=true) public class Sb_AP2 {}
// next class
@IsTest(SeeAllData='a') public class Sb_AP3 {}
// next class
@IsTest(OnInstall=true) public class Sb_AP4 {}
// next class
@IsTest(OnInstall='a') public class Sb_AP5 {}
// next class
@IsTest(isParallel=true) public class Sb_AP6 {}
// next class
@IsTest(isParallel='a') public class Sb_AP7 {}
// next class
@IsTest(critical=true) public class Sb_AP8 {}
// next class
@IsTest(critical='a') public class Sb_AP9 {}
// next class
@IsTest(testFor='ApexClass:Sb_AP0') public class Sb_AP10 {}
// next class
@IsTest(testFor=true) public class Sb_AP11 {}
// next class
@JsonAccess public class Sb_AP12 {}
// next class
@JsonAccess(nope=true) public class Sb_AP13 {}
// next class
@JsonAccess(serializable='always') public class Sb_AP14 {}
// next class
@JsonAccess(serializable=true) public class Sb_AP15 {}
// next class
@JsonAccess(deserializable='never') public class Sb_AP16 {}
// next class
@JsonAccess(deserializable=true) public class Sb_AP17 {}
// next class
@SuppressWarnings public class Sb_AP18 {}
// next class
@SuppressWarnings(nope=true) public class Sb_AP19 {}
// next class
@SuppressWarnings(value='a') public class Sb_AP20 {}
// next class
@SuppressWarnings(value=true) public class Sb_AP21 {}
// next class
@NamespaceAccessible public class Sb_AP22 {}
// next class
@NamespaceAccessible(nope=true) public class Sb_AP23 {}
// next class
@RestResource global class Sb_AP24 {}
// next class
@RestResource(nope=true) global class Sb_AP25 {}
// next class
@RestResource(urlMapping='/Sb_AP26/*') global class Sb_AP26 {}
// next class
public class Sb_AP27 { @AuraEnabled public static void m() {} }
// next class
public class Sb_AP28 { @AuraEnabled(nope=true) public static void m() {} }
// next class
public class Sb_AP29 { @AuraEnabled(cacheable=true) public static void m() {} }
// next class
public class Sb_AP30 { @AuraEnabled(cacheable='a') public static void m() {} }
// next class
public class Sb_AP31 { @AuraEnabled(continuation=true) public static void m() {} }
// next class
public class Sb_AP32 { @AuraEnabled(continuation='a') public static void m() {} }
// next class
public class Sb_AP33 { @Future public static void m() {} }
// next class
public class Sb_AP34 { @Future(nope=true) public static void m() {} }
// next class
public class Sb_AP35 { @Future(callout=true) public static void m() {} }
// next class
public class Sb_AP36 { @Future(callout='a') public static void m() {} }
// next class
public class Sb_AP37 { @RemoteAction public static void m() {} }
// next class
public class Sb_AP38 { @RemoteAction(nope=true) public static void m() {} }
// next class
public class Sb_AP39 { @RemoteAction(callout=true) public static void m() {} }
// next class
public class Sb_AP40 { @RemoteAction(callout='a') public static void m() {} }
// next class
public class Sb_AP41 { @InvocableMethod public static void m() {} }
// next class
public class Sb_AP42 { @InvocableMethod(nope=true) public static void m() {} }
// next class
public class Sb_AP43 { @InvocableMethod(callout=true) public static void m() {} }
// next class
public class Sb_AP44 { @InvocableMethod(callout='a') public static void m() {} }
// next class
public class Sb_AP45 { @InvocableMethod(label='a') public static void m() {} }
// next class
public class Sb_AP46 { @InvocableMethod(label=true) public static void m() {} }
// next class
public class Sb_AP47 { @InvocableMethod(description='a') public static void m() {} }
// next class
public class Sb_AP48 { @InvocableMethod(description=true) public static void m() {} }
// next class
public class Sb_AP49 { @InvocableMethod(category='a') public static void m() {} }
// next class
public class Sb_AP50 { @InvocableMethod(category=true) public static void m() {} }
// next class
public class Sb_AP51 { @InvocableMethod(iconName='slds:standard:account') public static void m() {} }
// next class
public class Sb_AP52 { @InvocableMethod(iconName=true) public static void m() {} }
// next class
public class Sb_AP53 { @TestVisible public static void m() {} }
// next class
public class Sb_AP54 { @TestVisible(nope=true) public static void m() {} }
// next class
public class Sb_AP55 { @SuppressWarnings public static void m() {} }
// next class
public class Sb_AP56 { @SuppressWarnings(nope=true) public static void m() {} }
// next class
public class Sb_AP57 { @SuppressWarnings(value='a') public static void m() {} }
// next class
public class Sb_AP58 { @SuppressWarnings(value=true) public static void m() {} }
// next class
public class Sb_AP59 { @InvocableVariable public String f; }
// next class
public class Sb_AP60 { @InvocableVariable(nope=true) public String f; }
// next class
public class Sb_AP61 { @InvocableVariable(required=true) public String f; }
// next class
public class Sb_AP62 { @InvocableVariable(required='a') public String f; }
// next class
public class Sb_AP63 { @InvocableVariable(label='a') public String f; }
// next class
public class Sb_AP64 { @InvocableVariable(label=true) public String f; }
// next class
public class Sb_AP65 { @InvocableVariable(description='a') public String f; }
// next class
public class Sb_AP66 { @InvocableVariable(description=true) public String f; }
// next class
public class Sb_AP67 { @InvocableVariable(placeholderText='a') public String f; }
// next class
public class Sb_AP68 { @InvocableVariable(placeholderText=true) public String f; }
// next class
public class Sb_AP69 { @InvocableVariable(defaultValue='a') public String f; }
// next class
public class Sb_AP70 { @InvocableVariable(defaultValue=true) public String f; }
// next class
public class Sb_AP71 { @AuraEnabled public String f; }
// next class
public class Sb_AP72 { @AuraEnabled(nope=true) public String f; }
// next class
public class Sb_AP73 { @TestVisible public String f; }
// next class
public class Sb_AP74 { @TestVisible(nope=true) public String f; }
// next class
public class Sb_AP75 { @SuppressWarnings public String f; }
// next class
public class Sb_AP76 { @SuppressWarnings(nope=true) public String f; }
// next class
public class Sb_AP77 { @SuppressWarnings(value='a') public String f; }
// next class
public class Sb_AP78 { @SuppressWarnings(value=true) public String f; }
// next class
@IsTest private class Sb_AP79 { @IsTest static void m() {} }
// next class
@IsTest private class Sb_AP80 { @IsTest(nope=true) static void m() {} }
// next class
@IsTest private class Sb_AP81 { @IsTest(SeeAllData=true) static void m() {} }
// next class
@IsTest private class Sb_AP82 { @IsTest(SeeAllData='a') static void m() {} }
// next class
@IsTest private class Sb_AP83 { @IsTest(OnInstall=true) static void m() {} }
// next class
@IsTest private class Sb_AP84 { @IsTest(OnInstall='a') static void m() {} }
// next class
@IsTest private class Sb_AP85 { @TestSetup static void m() {} }
// next class
@IsTest private class Sb_AP86 { @TestSetup(nope=true) static void m() {} }
// next class
@IsTest private class Sb_AP87 { @TestSetup(OnInstall=true) static void m() {} }
// next class
@IsTest private class Sb_AP88 { @TestSetup(OnInstall='a') static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP89/*') global class Sb_AP89 { @HttpGet global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP90/*') global class Sb_AP90 { @HttpGet(nope=true) global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP91/*') global class Sb_AP91 { @HttpGet(urlMapping='a') global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP92/*') global class Sb_AP92 { @HttpGet(urlMapping=true) global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP93/*') global class Sb_AP93 { @HttpPost global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP94/*') global class Sb_AP94 { @HttpPost(nope=true) global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP95/*') global class Sb_AP95 { @HttpPut global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP96/*') global class Sb_AP96 { @HttpPut(nope=true) global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP97/*') global class Sb_AP97 { @HttpPatch global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP98/*') global class Sb_AP98 { @HttpPatch(nope=true) global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP99/*') global class Sb_AP99 { @HttpDelete global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP100/*') global class Sb_AP100 { @HttpDelete(nope=true) global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP101/*') global class Sb_AP101 { @HttpGet @ReadOnly global static void m() {} }
// next class
@RestResource(urlMapping='/Sb_AP102/*') global class Sb_AP102 { @HttpGet @ReadOnly(nope=true) global static void m() {} }
// next class
public class Sb_AP103 { @AuraEnabled(cacheable=true scope='global') public static void m() {} }
// next class
public class Sb_AP104 { @AuraEnabled(scope=true) public static void m() {} }
