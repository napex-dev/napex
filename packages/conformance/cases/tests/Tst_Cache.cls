// variant: platform-cache
// What a test sees of Platform Cache: a session, values put by @TestSetup, values put by another test method, values put before the run.
@IsTest
private class Tst_Cache {
  @TestSetup
  static void setup() {
    Cache.Org.getPartition('local.SbCache').put('fromsetup', 'setup');
    Cache.Session.getPartition('local.SbCache').put('fromsetup', 'setup');
  }

  @IsTest
  static void sessionAvailable() {
    System.assertEquals(true, Cache.Session.isAvailable(), 'Cache.Session.isAvailable');
    System.assertEquals(true, Cache.Session.getPartition('local.SbCache').isAvailable(), 'partition isAvailable');
    System.assertEquals(true, Cache.Org.getPartition('local.SbCache').isAvailable(), 'org partition isAvailable');
  }

  @IsTest
  static void seesSetupValue() {
    System.assertEquals('setup', Cache.Org.getPartition('local.SbCache').get('fromsetup'), 'org value from setup');
    System.assertEquals('setup', Cache.Session.getPartition('local.SbCache').get('fromsetup'), 'session value from setup');
  }

  @IsTest
  static void putsOne() {
    Cache.Org.getPartition('local.SbCache').put('fromone', 'one');
    System.assertEquals('one', Cache.Org.getPartition('local.SbCache').get('fromone'), 'same method');
  }

  @IsTest
  static void seesAnotherMethodsValue() {
    System.assertEquals(null, Cache.Org.getPartition('local.SbCache').get('fromone'), 'a value another method put');
  }

  @IsTest
  static void seesValuesOfAnonymousRuns() {
    System.assertEquals(false, Cache.Org.getPartition('local.SbCache').contains('k'), 'a key anonymous Apex put');
    System.assertEquals(false, Cache.Org.getPartition('local.SbCache').contains('plain'), 'a default key anonymous Apex put');
  }
}
