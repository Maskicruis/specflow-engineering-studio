(() => {
  (function() {
    "use strict";
    const PACKAGE = "@dsh-local/view-7b7c3019-1041-480a-a016-da50399a4372";
    const NS = "standardUpdates";
    const PANEL_ID = PACKAGE;
    const RPC_CHANNEL = "/standard-updates-7b7c3019";
    const STACKED_MAX_WIDTH = 820;
    let React;
    let h;
    const zh = {
      panelTitle: "\u65B0\u80FD\u6E90\u89C4\u8303\u66F4\u65B0",
      pageTitle: "\u65B0\u80FD\u6E90\u89C4\u8303\u66F4\u65B0\u5E73\u53F0",
      kicker: "\u65B0\u80FD\u6E90\u5DE5\u7A0B \xB7 \u89C4\u8303\u52A8\u6001",
      lead: "\u6BCF\u65E5\u4ECE\u516C\u5F00\u6807\u51C6\u4FE1\u606F\u6E90\u6C47\u603B\u98CE\u7535\u3001\u5149\u4F0F\u3001\u50A8\u80FD\u7B49\u65B0\u80FD\u6E90\u5DE5\u7A0B\u7535\u6C14\u4E0E\u571F\u5EFA\u4E13\u4E1A\u89C4\u8303\u7684\u65B0\u589E\u3001\u4FEE\u8BA2\u3001\u5E9F\u6B62\u4FE1\u606F\u3002",
      back: "\u8FD4\u56DE\u5BF9\u8BDD",
      refresh: "\u91CD\u65B0\u6C47\u603B",
      refreshing: "\u6C47\u603B\u4E2D\u2026",
      loading: "\u6B63\u5728\u4ECE\u516C\u5F00\u6807\u51C6\u4FE1\u606F\u6E90\u6C47\u603B\u2026",
      loadingHint: "\u9996\u6B21\u6253\u5F00\u4F1A\u5148\u626B\u63CF\u672C\u673A SpecFlow \u77E5\u8BC6\u5E93\uFF0C\u518D\u5E76\u884C\u67E5\u8BE2\u884C\u4E1A\u6807\u51C6\u3001\u56FD\u5BB6\u6807\u51C6\u516C\u544A\u4E0E\u4F4F\u5EFA\u90E8\u5DE5\u7A0B\u5EFA\u8BBE\u56FD\u6807\u3002\u77E5\u8BC6\u5E93\u9996\u6B21\u5EFA\u8D26\u6216\u5168\u91CF\u91CD\u626B\u53EF\u80FD\u7A0D\u4E45\uFF1B\u516C\u5F00\u6807\u51C6\u67E5\u8BE2\u6700\u957F\u7EA6 30 \u79D2\u3002",
      loadError: "\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u6807\u51C6\u66F4\u65B0\u6570\u636E",
      loadErrorHint: "\u8BF7\u68C0\u67E5\u7F51\u7EDC\u540E\u91CD\u8BD5\uFF1B\u672A\u53D6\u5F97\u65B0\u6570\u636E\u524D\uFF0C\u4E0D\u5C55\u793A\u672A\u7ECF\u6838\u5B9E\u7684\u5185\u5BB9\u3002",
      retry: "\u91CD\u8BD5",
      stale: "\u672C\u6B21\u5237\u65B0\u5931\u8D25\uFF0C\u663E\u793A\u7684\u662F\u4E0A\u4E00\u6B21\u6210\u529F\u6C47\u603B\u7684\u5FEB\u7167\uFF08{time}\uFF09\u3002",
      staleReason: "\u5931\u8D25\u539F\u56E0\uFF1A{reason}",
      partial: "\u90E8\u5206\u68C0\u7D22\u8BCD\u83B7\u53D6\u5931\u8D25\uFF0C\u7ED3\u679C\u53EF\u80FD\u4E0D\u5B8C\u6574\uFF1A{terms}\u3002",
      sourceLabel: "\u6570\u636E\u6765\u6E90",
      sourceHbba: "\u884C\u4E1A\u6807\u51C6",
      sourceGb: "\u56FD\u5BB6\u6807\u51C6",
      sourceMohurd: "\u5DE5\u7A0B\u5EFA\u8BBE\u56FD\u6807",
      sourceSummary: "\u6570\u636E\u6765\u6E90\uFF1A{summary}",
      boundaryLabel: "\u6570\u636E\u8FB9\u754C",
      boundaryText: "\u81EA\u52A8\u67E5\u65B0\uFF1A\u56FD\u5BB6\u6807\u51C6\uFF08GB/GB/T/GB/Z\uFF09\uFF0B\u884C\u4E1A\u6807\u51C6\uFF08NB/T\u3001DL/T \u7B49\uFF09\uFF0B\u4F4F\u5EFA\u90E8\u5DE5\u7A0B\u5EFA\u8BBE\u56FD\u6807\uFF08GB 50xxx\uFF09\u3002",
      boundaryDetail: "\u81EA\u52A8\u67E5\u65B0\u6765\u6E90\uFF1A\u2460 \u56FD\u5BB6\u6807\u51C6\u5316\u7BA1\u7406\u59D4\u5458\u4F1A\u56FD\u5BB6\u6807\u51C6\u516C\u544A\uFF08GB/GB/T/GB/Z\uFF09\uFF1B\u2461 \u5168\u56FD\u6807\u51C6\u4FE1\u606F\u516C\u5171\u670D\u52A1\u5E73\u53F0\xB7\u884C\u4E1A\u6807\u51C6\u4FE1\u606F\u670D\u52A1\u5E73\u53F0\uFF08\u56FD\u5BB6\u80FD\u6E90\u5C40\u3001\u56FD\u5BB6\u53D1\u5C55\u6539\u9769\u59D4\u53D1\u5E03\u7684\u884C\u4E1A\u6807\u51C6\uFF09\uFF1B\u2462 \u4F4F\u623F\u57CE\u4E61\u5EFA\u8BBE\u90E8\u6807\u51C6\u516C\u544A\uFF08\u5DE5\u7A0B\u5EFA\u8BBE\u56FD\u5BB6\u6807\u51C6 GB 50xxx / GB/T 50xxx\uFF09\u3002\u56FD\u6807\u516C\u544A\u56DE\u626B\u81EA 2024-11-01\u3002\u4E13\u4E1A\u5206\u7C7B\u6309\u6807\u9898\u5173\u952E\u8BCD\u81EA\u52A8\u5F52\u7C7B\uFF0C\u4EC5\u4F9B\u53C2\u8003\u3002",
      collectedAt: "\u6C47\u603B\u4E8E {time}",
      statsAria: "\u5F53\u524D\u7B5B\u9009\u8303\u56F4\u7684\u66F4\u65B0\u7EDF\u8BA1",
      statsNote: "\u7EDF\u8BA1\u4E3A\u5F53\u524D\u4E13\u4E1A\u3001\u65F6\u95F4\u4E0E\u641C\u7D22\u6761\u4EF6\u4E0B\u7684\u5404\u7C7B\u578B\u5206\u5E03\uFF0C\u4E0D\u968F\u201C\u7C7B\u578B\u201D\u7B5B\u9009\u53D8\u5316\u3002",
      statTotal: "\u5F53\u524D\u8303\u56F4\u6536\u5F55",
      statNew: "\u65B0\u589E",
      statRevised: "\u4FEE\u8BA2",
      statAbolished: "\u5E9F\u6B62",
      filtersAria: "\u7B5B\u9009\u89C4\u8303\u66F4\u65B0",
      filterSpecialty: "\u4E13\u4E1A",
      filterRange: "\u65F6\u95F4",
      rangeBasis: "\u6309\u5907\u6848/\u5E9F\u6B62/\u516C\u544A\u65E5\u671F",
      filterType: "\u7C7B\u578B",
      filterAll: "\u5168\u90E8",
      specialtyElectrical: "\u7535\u6C14",
      specialtyCivil: "\u571F\u5EFA",
      specialtyGeneral: "\u7EFC\u5408",
      range30: "\u8FD130\u5929",
      range90: "\u8FD190\u5929",
      range365: "\u8FD1\u4E00\u5E74",
      rangeAll: "\u5168\u90E8",
      typeNew: "\u65B0\u589E",
      typeRevised: "\u4FEE\u8BA2",
      typeAbolished: "\u5E9F\u6B62",
      searchPlaceholder: "\u641C\u7D22\u6807\u51C6\u53F7\u6216\u540D\u79F0",
      searchAria: "\u641C\u7D22\u6807\u51C6\u53F7\u6216\u540D\u79F0",
      resultCount: "\u5F53\u524D\u7B5B\u9009 {n} \u9879",
      visibleCount: "\u5DF2\u663E\u793A {shown} / {total} \u9879",
      loadMore: "\u52A0\u8F7D\u66F4\u591A\uFF08\u5269\u4F59 {n} \u9879\uFF09",
      emptyTitle: "\u5F53\u524D\u7B5B\u9009\u4E0B\u6682\u65E0\u8BB0\u5F55",
      emptyHint: "\u53EF\u5207\u6362\u4E13\u4E1A\u6216\u7C7B\u578B\uFF0C\u6216\u653E\u5BBD\u65F6\u95F4\u8303\u56F4\u3002",
      clearSearch: "\u6E05\u9664\u641C\u7D22",
      groupCount: "{n} \u9879",
      dateUnknown: "\u65E5\u671F\u672A\u6CE8\u660E",
      metaIssued: "\u53D1\u5E03",
      metaEffective: "\u5B9E\u65BD",
      metaFiled: "\u5907\u6848",
      metaRepealed: "\u5E9F\u6B62",
      soon: "\u5373\u5C06\u5B9E\u65BD",
      classificationNote: "\u4E13\u4E1A\u6309\u6807\u9898\u5173\u952E\u8BCD\u81EA\u52A8\u5F52\u7C7B\uFF0C\u4EC5\u4F9B\u7B5B\u9009\u53C2\u8003\u3002",
      detailAria: "\u89C4\u8303\u8BE6\u60C5",
      detailEmptyTitle: "\u9009\u62E9\u4E00\u6761\u89C4\u8303\u67E5\u770B\u8BE6\u60C5",
      detailEmptyHint: "\u5DE6\u4FA7\u6309\u65E5\u671F\u6C47\u603B\u6BCF\u65E5\u66F4\u65B0\uFF1B\u70B9\u51FB\u4EFB\u610F\u4E00\u6761\u5373\u53EF\u67E5\u770B\u4E3B\u8981\u53D8\u5316\u3001\u6761\u6B3E\u5BF9\u6BD4\u4E0E\u8BBE\u8BA1\u63D0\u793A\u3002",
      officialDetail: "\u5B98\u65B9\u8457\u5F55\u8BE6\u60C5",
      officialFullText: "\u5B98\u65B9\u516C\u5F00\u6587\u672C",
      officialPdf: "\u65B0\u7248\u516C\u5F00PDF",
      blockSummary: "\u4E3B\u8981\u53D8\u5316\u6458\u8981",
      verifiedBadge: "\u5DF2\u6838\u9A8C \xB7 \u65B0\u7248\u524D\u8A00",
      pendingBadge: "\u5F85\u6838\u5B9E",
      summaryPending: "\u5F85\u6838\u5B9E\uFF1A\u5C1A\u672A\u4ECE\u5B98\u65B9\u516C\u5F00\u6587\u672C\u4E2D\u6838\u9A8C\u8BE5\u89C4\u8303\u7684\u4E3B\u8981\u53D8\u5316\u3002\u53EF\u5148\u67E5\u770B\u5B98\u65B9\u8457\u5F55\u4FE1\u606F\u4E0E\u6765\u6E90\u94FE\u63A5\uFF1B\u6B63\u5F0F\u4F7F\u7528\u524D\u8BF7\u6838\u5BF9\u6807\u51C6\u6B63\u6587\u3002",
      summaryNew: "\u65B0\u589E\u89C4\u8303\uFF0C\u65E0\u65E7\u7248\u53EF\u5BF9\u6BD4\u3002\u672C\u5E73\u53F0\u4EC5\u6838\u9A8C\u5B98\u65B9\u8457\u5F55\u4FE1\u606F\uFF0C\u89C4\u8303\u5185\u5BB9\u8BF7\u4EE5\u6B63\u5F0F\u51FA\u7248\u6587\u672C\u4E3A\u51C6\u3002",
      summaryAbolished: "\u5DF2\u5E9F\u6B62\u89C4\u8303\uFF0C\u65E0\u65B0\u7248\u53EF\u5BF9\u6BD4\u3002\u5E9F\u6B62\u4F9D\u636E\u53CA\u66FF\u4EE3\u5173\u7CFB\u5F85\u6838\u5B9E\uFF0C\u8BF7\u4EE5\u5B98\u65B9\u516C\u544A\u4E3A\u51C6\u3002",
      blockCompare: "\u65B0\u7248\u524D\u8A00\u53D8\u5316\u8981\u70B9\uFF08\u65E7\u7248\u539F\u6587\u5F85\u6838\u5B9E\uFF09",
      compareExplain: "\u4EE5\u4E0B\u5355\u680F\u6458\u5F55\u81EA\u65B0\u7248\u6807\u51C6\u5B98\u65B9\u516C\u5F00PDF\u201C\u524D\u8A00\u201D\u7684\u53D8\u5316\u8981\u70B9\uFF0C\u5E76\u975E\u65B0\u65E7\u6761\u6587\u9010\u6761\u5BF9\u7167\u3002\u65E7\u7248\u5168\u6587\u672A\u5728\u5B98\u65B9\u5E73\u53F0\u516C\u5F00\uFF0C\u4E0D\u80FD\u6838\u5BF9\u7684\u65E7\u7248\u539F\u6587\u7EDF\u4E00\u6807\u6CE8\u201C\u5F85\u6838\u5B9E\u201D\uFF1B\u672C\u5E73\u53F0\u4E0D\u7F16\u9020\u65E7\u7248\u6761\u6587\u3002",
      compareOldPending: "\u65E7\u7248\u539F\u6587\u5F85\u6838\u5B9E",
      notApplicableBadge: "\u4E0D\u9002\u7528",
      comparePending: "\u5F85\u6838\u5B9E\uFF1A\u672A\u83B7\u53D6\u53EF\u6838\u9A8C\u7684\u65B0\u65E7\u7248\u672C\u5168\u6587\uFF0C\u65E0\u6CD5\u751F\u6210\u6761\u6B3E\u5BF9\u6BD4\u3002",
      compareNotApplicableNew: "\u65B0\u589E\u89C4\u8303\u6CA1\u6709\u65E7\u7248\u53EF\u4F9B\u5BF9\u6BD4\u3002",
      compareNotApplicableAbolished: "\u5DF2\u5E9F\u6B62\u89C4\u8303\u6CA1\u6709\u65B0\u7248\u53EF\u4F9B\u5BF9\u6BD4\u3002",
      compareShowAll: "\u5C55\u5F00\u5168\u90E8 {n} \u6761",
      compareShowLess: "\u6536\u8D77",
      kindAdded: "\u589E\u52A0",
      kindRemoved: "\u5220\u9664",
      kindChanged: "\u8C03\u6574",
      blockNotes: "\u8BBE\u8BA1\u4EBA\u5458\u6CE8\u610F\u4E8B\u9879",
      notesExplain: "\u636E\u65B0\u7248\u524D\u8A00\u53D8\u5316\u6761\u76EE\u5F52\u7EB3\uFF0C\u4F9B\u8BBE\u8BA1\u4EA4\u5E95\u548C\u6821\u5BA1\u81EA\u67E5\uFF1B\u6280\u672F\u7EC6\u8282\u4EE5\u6807\u51C6\u6B63\u6587\u4E3A\u51C6\u3002",
      notesPending: "\u5F85\u6838\u5B9E\uFF1A\u5C1A\u65E0\u53EF\u9760\u5168\u6587\u53EF\u4F9B\u63D0\u70BC\uFF0C\u6682\u4E0D\u7ED9\u51FA\u6CE8\u610F\u4E8B\u9879\u3002",
      notesPendingNew: "\u5C1A\u672A\u6838\u9A8C\u5168\u6587\uFF1B\u91C7\u7528\u65B0\u589E\u89C4\u8303\u524D\u8BF7\u4EE5\u6B63\u5F0F\u51FA\u7248\u6587\u672C\u4E3A\u51C6\u3002",
      notesPendingAbolished: "\u5DF2\u5E9F\u6B62\u89C4\u8303\u65E0\u65B0\u7248\uFF1B\u8BF7\u6838\u5B9E\u5E9F\u6B62\u4F9D\u636E\u4E0E\u66FF\u4EE3\u6807\u51C6\u540E\u518D\u66F4\u65B0\u8BBE\u8BA1\u4F9D\u636E\u3002",
      blockScope: "\u9002\u7528\u8303\u56F4",
      blockOfficial: "\u5B98\u65B9\u8457\u5F55",
      blockEvidence: "\u6765\u6E90\u4E0E\u6838\u9A8C\u8BF4\u660E",
      published: "\u53D1\u5E03\u65E5\u671F",
      effective: "\u5B9E\u65BD\u65E5\u671F",
      filed: "\u5907\u6848\u65E5\u671F",
      repealed: "\u5E9F\u6B62\u65E5\u671F",
      filingNo: "\u5907\u6848\u53F7",
      replaces: "\u4EE3\u66FF\u6807\u51C6",
      dept: "\u6279\u51C6\u53D1\u5E03\u90E8\u95E8",
      industryClass: "\u884C\u4E1A\u5206\u7C7B",
      standardKind: "\u6807\u51C6\u7C7B\u522B",
      ccs: "\u4E2D\u56FD\u6807\u51C6\u5206\u7C7B\u53F7",
      ics: "\u56FD\u9645\u6807\u51C6\u5206\u7C7B\u53F7",
      status: "\u6807\u51C6\u72B6\u6001",
      draftingUnits: "\u8D77\u8349\u5355\u4F4D",
      statusCurrent: "\u73B0\u884C",
      statusSoon: "\u5373\u5C06\u5B9E\u65BD",
      statusAbolished: "\u5E9F\u6B62",
      evidenceVerified: "\u53D8\u5316\u6761\u76EE\u6765\u6E90\uFF1A\u65B0\u7248\u6807\u51C6\u5B98\u65B9\u516C\u5F00PDF\u7684\u201C\u524D\u8A00\u201D\uFF08\u6838\u9A8C\u65E5\u671F {date}\uFF09\u3002\u65E7\u7248\u5168\u6587\uFF1A\u5B98\u65B9\u5E73\u53F0\u672A\u516C\u5F00\u3002",
      evidencePending: "\u5F53\u524D\u6765\u6E90\u4EC5\u63D0\u4F9B\u5B98\u65B9\u8457\u5F55\u4FE1\u606F\uFF1B\u5C1A\u672A\u53D6\u5F97\u53EF\u6838\u9A8C\u5168\u6587\u3002",
      caveatLabel: "\u6CE8\u610F",
      detailLoading: "\u6B63\u5728\u8BFB\u53D6\u5B98\u65B9\u8457\u5F55\u8BE6\u60C5\u2026",
      detailError: "\u5B98\u65B9\u8457\u5F55\u8BE6\u60C5\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\uFF1B\u4E0B\u65B9\u4EC5\u663E\u793A\u5217\u8868\u8457\u5F55\u4FE1\u606F\uFF0C\u9002\u7528\u8303\u56F4\u4E0E\u8D77\u8349\u4FE1\u606F\u5F85\u6838\u5B9E\u3002",
      detailRetry: "\u91CD\u65B0\u8BFB\u53D6",
      footnote: "\u672C\u5E73\u53F0\u4E3A\u516C\u5F00\u6807\u51C6\u4FE1\u606F\u7684\u6C47\u603B\u5C55\u793A\uFF0C\u4E0D\u66FF\u4EE3\u6B63\u5F0F\u6807\u51C6\u6587\u672C\uFF1B\u6807\u51C6\u72B6\u6001\u3001\u65E5\u671F\u4E0E\u6761\u6B3E\u4EE5\u5B98\u65B9\u53D1\u5E03\u4E3A\u51C6\u3002\u65F6\u95F4\u7B5B\u9009\uFF1A\u884C\u4E1A\u6807\u51C6\u65B0\u589E/\u4FEE\u8BA2\u6309\u5907\u6848\u65E5\u671F\u3001\u5E9F\u6B62\u6309\u5E9F\u6B62\u65E5\u671F\uFF1B\u56FD\u5BB6\u6807\u51C6\u4E0E\u5DE5\u7A0B\u5EFA\u8BBE\u56FD\u6807\u6309\u516C\u544A\u65E5\u671F\u3002\u7C7B\u522B\u6309\u6765\u6E90\u72B6\u6001\u3001\u201C\u4EE3\u66FF\u6807\u51C6\u201D\u8457\u5F55\u53CA\u516C\u544A\u4E2D\u7684\u5C40\u90E8\u4FEE\u8BA2\u5F52\u7EB3\u3002\u9875\u9762\u9996\u6B21\u6253\u5F00\u65F6\u6309\u65E5\u6C47\u603B\uFF0C\u70B9\u51FB\u201C\u91CD\u65B0\u6C47\u603B\u201D\u53EF\u7ACB\u5373\u91CD\u65B0\u67E5\u8BE2\u3002",
      verifiedChanges: "\u5171 {n} \u6761\u53D8\u5316\u8981\u70B9",
      noChanges: "\u65B0\u7248\u524D\u8A00\u672A\u5217\u51FA\u5177\u4F53\u53D8\u5316\u6761\u76EE\u3002",
      detailSectionScopeEmpty: "\u5F85\u6838\u5B9E\uFF1A\u5B98\u65B9\u8457\u5F55\u8BE6\u60C5\u6682\u4E0D\u53EF\u7528\u3002",
      stageKbScan: "\u6B63\u5728\u626B\u63CF\u77E5\u8BC6\u5E93\uFF08SpecFlow\uFF09\u2026",
      stageKbFullScan: "\u6B63\u5728\u5168\u91CF\u91CD\u626B\u77E5\u8BC6\u5E93\uFF08SpecFlow\uFF09\u2026",
      stageOfficialQuery: "\u6B63\u5728\u67E5\u8BE2\u516C\u5F00\u6807\u51C6\u2026",
      stageKbMatching: "\u6B63\u5728\u66F4\u65B0\u77E5\u8BC6\u5E93\u5339\u914D\u2026",
      refreshFailed: "\u516C\u5F00\u6807\u51C6\u5237\u65B0\u5931\u8D25\uFF1A{message}\uFF08\u4ECD\u663E\u793A\u4E0A\u6B21\u5FEB\u7167\uFF09\u3002",
      kbKicker: "SpecFlow \xB7 \u672C\u673A\u77E5\u8BC6\u5E93",
      kbTitle: "\u77E5\u8BC6\u5E93\u66F4\u65B0\u63D0\u9192",
      kbDescription: "\u53EA\u8BFB\u5339\u914D\u672C\u673A\u65B0\u80FD\u6E90\u8BBE\u8BA1\u52A9\u624B\uFF08SpecFlow\uFF09\u77E5\u8BC6\u5E93\uFF1A\u5F53\u5B98\u65B9\u4FEE\u8BA2\u6761\u76EE\u6240\u4EE3\u66FF\u7684\u65E7\u7248\u6807\u51C6\u53F7\u5DF2\u5728\u77E5\u8BC6\u5E93\u65F6\u63D0\u9192\u3002",
      kbConnected: "SpecFlow {version} \u5DF2\u8FDE\u63A5",
      kbConnectedNoVersion: "SpecFlow \u5DF2\u8FDE\u63A5",
      kbRescan: "\u589E\u91CF\u91CD\u65B0\u626B\u63CF",
      kbFullRescan: "\u5168\u91CF\u91CD\u626B",
      kbRescanShort: "\u91CD\u65B0\u626B\u63CF",
      kbRescanning: "\u626B\u63CF\u4E2D\u2026",
      kbRescanHelp: "\u300C\u91CD\u65B0\u626B\u63CF\u300D\u9ED8\u8BA4\u589E\u91CF\uFF1A\u53EA\u91CD\u67E5\u65B0\u589E\u3001\u5143\u6570\u636E\u53D8\u5316\u6216\u4E0A\u6B21\u5931\u8D25\u7684\u5019\u9009\uFF0C\u4E0D\u8BFB\u53D6\u672A\u53D8 Markdown\uFF08\u7701\u65F6\u3001\u7701 token\uFF1B\u4E0D\u8C03\u7528\u6A21\u578B\uFF09\u3002\u300C\u5168\u91CF\u91CD\u626B\u300D\u4F1A\u91CD\u8BFB\u5168\u90E8\u89C4\u8303 Markdown \u5E76\u91CD\u7B97 hash\uFF0C\u53EF\u53D1\u73B0\u5143\u6570\u636E\u6CA1\u53D8\u4F46\u6B63\u6587\u5DF2\u53D8\u5316\uFF1B\u4EE3\u4EF7\u662F\u66F4\u591A\u672C\u5730\u8BFB\u53D6\u548C\u8017\u65F6\uFF08\u4ECD\u4E0D\u8C03\u7528\u6A21\u578B\uFF09\u3002",
      kbStateOnline: "\u5DF2\u8FDE\u63A5",
      kbStateDegraded: "\u5DF2\u8FDE\u63A5\uFF08\u80FD\u529B\u63A2\u6D4B\u90E8\u5206\u5931\u8D25\uFF09",
      kbCompactOnline: "\u5DF2\u8FDE\u63A5 \xB7 {codes} \u4E2A\u6807\u51C6\u53F7",
      kbCompactDegraded: "\u5DF2\u8FDE\u63A5\uFF08\u80FD\u529B\u63A2\u6D4B\u90E8\u5206\u5931\u8D25\uFF09\xB7 {codes} \u4E2A\u6807\u51C6\u53F7",
      kbDetailsSummary: "\u626B\u63CF\u8BE6\u60C5\u4E0E\u8BF4\u660E",
      kbDetailsCounts: "ready {ready} \xB7 \u89C4\u8303\u6587\u6863 {standard} \xB7 \u6807\u51C6\u53F7 {codes} \xB7 \u672A\u8BC6\u522B {other} \xB7 \u5F02\u5E38/\u672A\u5C31\u7EEA {nonReady} \xB7 \u91CD\u590D\u526F\u672C {duplicates}",
      kbDetailsDiff: "\u4E0A\u6B21\u626B\u63CF\uFF1A\u65B0\u589E {added} \xB7 \u5185\u5BB9\u53D8\u5316 {contentChanged} \xB7 \u79FB\u9664 {removed} \xB7 \u5143\u6570\u636E\u53D8\u5316 {metadataChanged}",
      kbDetailsBaselineTag: "\u9996\u6B21\u5EFA\u8D26",
      kbConnectedDegraded: "SpecFlow {version} \u5DF2\u8FDE\u63A5\uFF08\u80FD\u529B\u63A2\u6D4B\u90E8\u5206\u5931\u8D25\uFF09",
      kbStateDisconnected: "\u672A\u8FD0\u884C / \u65E0\u6CD5\u8FDE\u63A5",
      kbStateTimeout: "\u8BF7\u6C42\u8D85\u65F6",
      kbStateNotFound: "\u63A5\u53E3\u4E0D\u5B58\u5728\uFF08404\uFF09",
      kbStateHttpError: "\u8FD4\u56DE HTTP \u9519\u8BEF",
      kbStateInvalidResponse: "\u54CD\u5E94\u683C\u5F0F\u65E0\u6548",
      kbStateApiError: "\u63A5\u53E3\u8FD4\u56DE\u9519\u8BEF",
      kbStateInvalidConfig: "\u914D\u7F6E\u65E0\u6548",
      kbStateNetworkError: "\u7F51\u7EDC\u9519\u8BEF",
      kbStateNotScanned: "\u5C1A\u672A\u626B\u63CF",
      kbStateUnknown: "\u672A\u77E5\u72B6\u6001",
      kbStateScanFailed: "\u77E5\u8BC6\u5E93\u626B\u63CF\u5931\u8D25",
      kbOfflineTitle: "\u77E5\u8BC6\u5E93\u626B\u63CF\u672A\u5B8C\u6210",
      kbOfflineHint: "\u65E0\u6CD5\u4ECE\u672C\u673A\u65B0\u80FD\u6E90\u8BBE\u8BA1\u52A9\u624B\uFF08SpecFlow\uFF09\u53D6\u5F97\u6700\u65B0\u77E5\u8BC6\u5E93\u53F0\u8D26\uFF0C\u56E0\u6B64\u4E0D\u663E\u793A\u201C\u65E0\u547D\u4E2D\u201D\u6216\u96F6\u63D0\u9192\u3002\u8BF7\u786E\u8BA4 SpecFlow \u6B63\u5728\u8FD0\u884C\u540E\u91CD\u8BD5\u3002",
      kbScanFailedTitle: "\u77E5\u8BC6\u5E93\u626B\u63CF\u672A\u5B8C\u6210\uFF08\u53F0\u8D26\u9519\u8BEF\uFF09",
      kbScanFailedHint: "SpecFlow \u53EF\u80FD\u4ECD\u5728\u7EBF\uFF0C\u4F46\u672C\u5730\u77E5\u8BC6\u5E93\u53F0\u8D26\u8BFB\u53D6\u6216\u5199\u5165\u5931\u8D25\uFF0C\u672C\u8F6E\u626B\u63CF\u672A\u5B8C\u6210\uFF1B\u4E0D\u4F1A\u663E\u793A\u6B63\u5E38\u96F6\u63D0\u9192\u6216\u5F53\u524D\u5339\u914D\u7ED3\u679C\u3002\u8BF7\u67E5\u770B\u9519\u8BEF\u5E76\u91CD\u8BD5\u3002",
      kbErrPhaseLedgerRead: "\u53F0\u8D26\u8BFB\u53D6\u5931\u8D25",
      kbErrPhaseLedgerWrite: "\u53F0\u8D26\u5199\u5165\u5931\u8D25",
      kbNoLedgerTitle: "\u77E5\u8BC6\u5E93\u5728\u7EBF\uFF0C\u4F46\u672C\u5730\u53F0\u8D26\u4E0D\u53EF\u7528",
      kbNoLedgerHint: "\u672C\u8F6E\u65E0\u6CD5\u8BFB\u53D6\u6216\u4FDD\u5B58\u77E5\u8BC6\u5E93\u53F0\u8D26\uFF0C\u65E0\u6CD5\u786E\u8BA4\u5339\u914D\u7ED3\u679C\uFF1B\u4E0D\u4F1A\u663E\u793A\u6B63\u5E38\u7684\u96F6\u63D0\u9192\u3002\u8BF7\u67E5\u770B\u9519\u8BEF\u5E76\u91CD\u65B0\u626B\u63CF\u3002",
      kbOfflineLast: "\u4E0A\u6B21\u6210\u529F\u626B\u63CF\uFF1A{time} \xB7 {ready} \u7BC7\uFF08\u89C4\u8303\u6587\u6863 {standard} \u7BC7\uFF09",
      kbOfflineNoLedger: "\u5C1A\u65E0\u672C\u5730\u77E5\u8BC6\u5E93\u53F0\u8D26\uFF08\u9996\u6B21\u626B\u63CF\u672A\u5B8C\u6210\uFF09\u3002",
      kbOfflineEndpoint: "\u5730\u5740\uFF1A{baseUrl}",
      kbOfflineError: "\u8BE6\u60C5\uFF1A{message}",
      kbStats: "\u77E5\u8BC6\u5E93\u5DF2\u626B\u63CF {ready} \u7BC7 \xB7 \u89C4\u8303\u6587\u6863 {standard} \u7BC7\uFF08{codes} \u4E2A\u6807\u51C6\u53F7\uFF09\xB7 \u4E0A\u8F6E\u53D8\u66F4 {changes}",
      kbStatsBaseline: "\u77E5\u8BC6\u5E93\u5DF2\u626B\u63CF {ready} \u7BC7 \xB7 \u89C4\u8303\u6587\u6863 {standard} \u7BC7\uFF08{codes} \u4E2A\u6807\u51C6\u53F7\uFF09\xB7 \u9996\u6B21\u5EFA\u8D26",
      kbStatsDetail: "\u91CD\u590D\u526F\u672C {duplicates} \u7BC7 \xB7 \u672A\u8BC6\u522B\u6807\u51C6\u53F7\u8D44\u6599 {other} \u7BC7 \xB7 \u5DF2\u8DF3\u8FC7\u672A ready \u6587\u6863 {nonReady} \u7BC7",
      kbFingerprintLine: "\u53F0\u8D26\u6307\u7EB9 {fp} \xB7 \u626B\u63CF\u4E8E {time}",
      kbFingerprintChangedLine: "\u53F0\u8D26\u6307\u7EB9 {prev} \u2192 {fp} \xB7 \u626B\u63CF\u4E8E {time}",
      kbNoRemindersTitle: "\u6682\u65E0\u201C\u77E5\u8BC6\u5E93\u65E7\u7248\u88AB\u65B0\u7248\u4EE3\u66FF\u201D\u7684\u5339\u914D",
      kbNoRemindersHint: "\u5F53\u524D\u5B98\u65B9\u5FEB\u7167\u7684\u4FEE\u8BA2\u6761\u76EE\u4E2D\uFF0C\u88AB\u4EE3\u66FF\u6807\u51C6\u53F7\u672A\u547D\u4E2D\u77E5\u8BC6\u5E93\u53F0\u8D26\u3002\u5339\u914D\u4EC5\u4F7F\u7528\u5F52\u4E00\u5316\u6807\u51C6\u53F7\u7CBE\u786E\u6BD4\u5BF9\u3002",
      kbNoRemindersShort: "\u5DF2\u626B\u63CF\u77E5\u8BC6\u5E93\uFF0C\u6682\u65E0\u9700\u5173\u6CE8\u7684\u89C4\u8303\u66F4\u65B0\u3002",
      kbScannedAtShort: "{time} \u626B\u63CF",
      kbPartialEmpty: "\u672C\u8F6E\u6CA1\u6709\u5339\u914D\u5230\u65E7\u7248\u63D0\u9192\uFF0C\u4F46\u6709 {n} \u7BC7\u89C4\u8303\u6587\u6863\u7684 Markdown \u6307\u7EB9\u672A\u83B7\u53D6\u6216\u5DF2\u8FC7\u671F\uFF0C\u77E5\u8BC6\u5E93\u626B\u63CF\u4E0D\u5B8C\u6574\uFF0C\u7ED3\u679C\u5F85\u6838\u5B9E\u3002",
      kbSameCountSummary: "\u53E6\u6709 {n} \u6761\u5B98\u65B9\u89C4\u8303\u7684\u540C\u4E00\u7248\u672C\u5DF2\u5B58\u5728\u4E8E\u77E5\u8BC6\u5E93\uFF08\u975E\u66F4\u65B0\u63D0\u9192\uFF09\u3002",
      kbReminderLead: "\u636E\u5B98\u65B9\u201C\u4EE3\u66FF\u6807\u51C6\u201D\u8457\u5F55\uFF0C\u65B0\u7248 {newCode} \u4EE3\u66FF/\u66F4\u65B0\u4E86\u65E7\u7248\u6807\u51C6\u53F7 {codes}\uFF1B\u77E5\u8BC6\u5E93\u4E2D\u5B58\u6709\u8BE5\u65E7\u7248\u7684\u672C\u5730\u526F\u672C\u300A{oldTitle}\u300B\uFF0C\u5EFA\u8BAE\u6838\u5BF9\u8BBE\u8BA1\u4F9D\u636E\u662F\u5426\u9700\u8981\u66F4\u65B0\u3002",
      kbReminderShortLead: "\u300A{oldTitle}\u300B\u6709\u66F4\u65B0",
      kbReminderShortNew: "\u65B0\u7248\uFF1A{code} {title}",
      kbReminderShortEffective: "\u5B9E\u65BD\uFF1A{date}",
      kbReminderOldCodes: "\u65E7\u6807\u51C6\u53F7\uFF1A{codes}",
      kbReminderCopies: "\u77E5\u8BC6\u5E93\u65E7\u7248\u526F\u672C {n} \u7BC7",
      kbViewCompare: "\u67E5\u770B\u5BF9\u6BD4",
      kbOpenOfficial: "\u5B98\u65B9\u6765\u6E90",
      kbHashFailures: "\u6709 {n} \u7BC7\u89C4\u8303\u6587\u6863\u7684 Markdown \u6307\u7EB9\u83B7\u53D6\u5931\u8D25\u6216\u5DF2\u8FC7\u671F\uFF0C\u76F8\u5173\u63D0\u9192\u53EF\u80FD\u4E0D\u5B8C\u6574\uFF08\u5F85\u6838\u5B9E\uFF09\u3002",
      kbScanRpcError: "\u77E5\u8BC6\u5E93\u626B\u63CF\u8BF7\u6C42\u5931\u8D25\uFF1A{message}",
      kbPreviewOpen: "\u5C55\u5F00\u9884\u89C8",
      kbPreviewLoading: "\u6B63\u5728\u8BFB\u53D6 Markdown \u9884\u89C8\u2026",
      kbPreviewClose: "\u6536\u8D77\u9884\u89C8",
      kbPreviewError: "Markdown \u9884\u89C8\u8BFB\u53D6\u5931\u8D25\uFF1A{message}",
      kbPreviewMeta: "\u4EC5\u9884\u89C8\u524D {shown} \u5B57 / \u5168\u6587 {total} \u5B57\uFF08\u4E0D\u4F20\u8F93\u5168\u6587\uFF09",
      kbPreviewVersion: "\u9884\u89C8\u8BFB\u53D6\u4E8E {time} \xB7 \u5185\u5BB9\u6307\u7EB9 {hash} \xB7 \u53F0\u8D26\u626B\u63CF\u4E8E {scanTime}",
      kbOpenMarkdown: "\u6253\u5F00\u77E5\u8BC6\u5E93\u65E7\u7248 Markdown",
      kbDocId: "docId",
      kbGroupLabel: "\u5206\u7EC4",
      kbPagesLabel: "\u9875\u6570",
      kbLastUpdated: "\u6700\u540E\u66F4\u65B0",
      kbHashLabel: "\u5185\u5BB9 hash",
      kbHashStaleLabel: "\u4E0A\u6B21\u6307\u7EB9\uFF0C\u5F85\u91CD\u6838",
      kbHashMissing: "\u2014",
      kbOldSectionTitle: "\u77E5\u8BC6\u5E93\u65E7\u7248",
      kbNoOldDoc: "\u77E5\u8BC6\u5E93\u53F0\u8D26\u4E2D\u672A\u5339\u914D\u5230\u8BE5\u89C4\u8303\u7684\u65E7\u7248\uFF08\u6309\u5F52\u4E00\u5316\u6807\u51C6\u53F7\u7CBE\u786E\u5339\u914D\uFF09\u3002",
      kbNoOldDocOffline: "\u77E5\u8BC6\u5E93\u5F53\u524D\u4E0D\u53EF\u7528\u6216\u626B\u63CF\u672A\u5B8C\u6210\uFF0C\u65E0\u6CD5\u786E\u8BA4\u662F\u5426\u5B58\u5728\u65E7\u7248\u3002",
      kbStaleLedgerNote: "\u77E5\u8BC6\u5E93\u5F53\u524D\u4E0D\u53EF\u7528\u6216\u626B\u63CF\u672A\u5B8C\u6210\uFF1B\u4EE5\u4E0B\u5339\u914D\u6765\u81EA\u4E0A\u6B21\u6210\u529F\u626B\u63CF\u7684\u53F0\u8D26\uFF08{time}\uFF09\u3002",
      kbSameEditionTitle: "\u77E5\u8BC6\u5E93\u540C\u7248\u672C\u6587\u6863",
      kbUngrouped: "\u672A\u5206\u7EC4",
      kbBadgeOld: "\u77E5\u8BC6\u5E93\u5DF2\u6709\u65E7\u7248",
      kbFocusAdjusted: "\u5DF2\u81EA\u52A8\u6E05\u9664\u4F1A\u906E\u6321\u8BE5\u6761\u76EE\u7684\u7B5B\u9009\u6761\u4EF6\uFF08\u4E13\u4E1A/\u65F6\u95F4/\u7C7B\u578B/\u641C\u7D22\uFF09\uFF0C\u4EE5\u663E\u793A\u5BF9\u5E94\u5B98\u65B9\u6761\u76EE\u53CA\u5BF9\u6BD4\u3002",
      kbLedgerPath: "\u672C\u5730\u53F0\u8D26\uFF1A{path}",
      kbAuthorityNote: "\u8BF4\u660E\uFF1A\u77E5\u8BC6\u5E93\u662F\u672C\u673A\u526F\u672C\uFF0Chash \u53EA\u8BC1\u660E\u8BE5\u526F\u672C\u7684\u5185\u5BB9\uFF1B\u5339\u914D\u53EA\u8BF4\u660E\u6807\u51C6\u53F7\u88AB\u4EE3\u66FF\uFF0C\u4E0D\u7B49\u4E8E\u6B63\u5F0F\u6807\u51C6\u7ED3\u8BBA\uFF0C\u8BF7\u4EE5\u6B63\u5F0F\u6807\u51C6\u6587\u672C\u4E3A\u51C6\u3002"
    };
    const en = {
      panelTitle: "Standards update",
      pageTitle: "New energy standards update",
      kicker: "New energy engineering \xB7 standards watch",
      lead: "A daily digest of new, revised and withdrawn public standards for wind, solar and energy-storage engineering, with electrical and civil filters.",
      back: "Back to conversation",
      refresh: "Refresh now",
      refreshing: "Refreshing\u2026",
      loading: "Collecting from the public standards source\u2026",
      loadingHint: "The first visit scans the local SpecFlow knowledge base, then queries industry standards, national-standard announcements and MOHURD engineering-construction standards in parallel. The initial knowledge-base ledger or a full rescan may take longer; official queries stop after about 30 seconds.",
      loadError: "The standards digest is temporarily unavailable",
      loadErrorHint: "Check the network and retry. No unverified updates are shown when fresh data is unavailable.",
      retry: "Retry",
      stale: "The last refresh failed. Showing the previous successful snapshot ({time}).",
      staleReason: "Reason: {reason}",
      partial: "Some search terms failed, so the result may be incomplete: {terms}.",
      sourceLabel: "Source",
      sourceHbba: "Industry standards",
      sourceGb: "National standards",
      sourceMohurd: "Engineering-construction national standards",
      sourceSummary: "Sources: {summary}",
      boundaryLabel: "Data boundary",
      boundaryText: "Auto-query: national standards (GB/GB/T/GB/Z) + industry standards (NB/T, DL/T, etc.) + MOHURD engineering-construction national standards (GB 50xxx).",
      boundaryDetail: "Auto-query sources: (1) SAMR national-standard announcements (GB/GB/T/GB/Z); (2) the Industry Standards Information Service Platform of the National Public Standards Service Platform (industry standards issued by the National Energy Administration or the National Development and Reform Commission); (3) MOHURD standard announcements (engineering-construction national standards GB 50xxx / GB/T 50xxx). National-standard announcements are backfilled from 2024-11-01. Discipline is inferred from title keywords for filtering only.",
      collectedAt: "Collected {time}",
      statsAria: "Update counts for the current filters",
      statsNote: "Counts show the type distribution for the current discipline, period and search; they do not change with the Type filter.",
      statTotal: "Records in range",
      statNew: "New",
      statRevised: "Revised",
      statAbolished: "Withdrawn",
      filtersAria: "Filter standards updates",
      filterSpecialty: "Discipline",
      filterRange: "Period",
      rangeBasis: "by filing / withdrawal / announcement date",
      filterType: "Type",
      filterAll: "All",
      specialtyElectrical: "Electrical",
      specialtyCivil: "Civil",
      specialtyGeneral: "General",
      range30: "30 days",
      range90: "90 days",
      range365: "1 year",
      rangeAll: "All time",
      typeNew: "New",
      typeRevised: "Revised",
      typeAbolished: "Withdrawn",
      searchPlaceholder: "Search code or title",
      searchAria: "Search by standard code or title",
      resultCount: "{n} matching records",
      visibleCount: "Showing {shown} / {total}",
      loadMore: "Show more ({n} left)",
      emptyTitle: "No records match these filters",
      emptyHint: "Try another discipline or type, or widen the period.",
      clearSearch: "Clear search",
      groupCount: "{n} records",
      dateUnknown: "Date not recorded",
      metaIssued: "Published",
      metaEffective: "Effective",
      metaFiled: "Filed",
      metaRepealed: "Withdrawn",
      soon: "not yet effective",
      classificationNote: "Discipline is inferred from title keywords for filtering only.",
      detailAria: "Standard details",
      detailEmptyTitle: "Select a standard to view details",
      detailEmptyHint: "Daily updates are grouped by date on the left. Select one to view the change summary, clause comparison and design notes.",
      officialDetail: "Official record",
      officialFullText: "Official public text",
      officialPdf: "New-edition PDF",
      blockSummary: "Summary of main changes",
      verifiedBadge: "Verified \xB7 new preface",
      pendingBadge: "Pending verification",
      summaryPending: "Pending verification: the main changes have not been verified against official public text. Review the official record and source link, and confirm against the published standard before use.",
      summaryNew: "New standard, with no previous edition to compare. Only the official record has been verified; the content remains subject to the published text.",
      summaryAbolished: "Withdrawn standard, with no new edition to compare. The withdrawal basis and replacement relationship remain pending verification against the official announcement.",
      blockCompare: "Change points in the new preface (old-edition text pending verification)",
      compareExplain: "This single-column excerpt quotes change points from the \u201CForeword\u201D of the official new-edition PDF. It is not a clause-by-clause old/new comparison. The old full text is not published on the official platform, so every old-text item is marked pending verification; no old clauses are invented.",
      compareOldPending: "Old-edition text pending verification",
      notApplicableBadge: "Not applicable",
      comparePending: "Pending verification: no reliable new-and-old full texts were available, so no clause comparison can be produced.",
      compareNotApplicableNew: "A new standard has no previous edition to compare.",
      compareNotApplicableAbolished: "A withdrawn standard has no new edition to compare.",
      compareShowAll: "Show all {n} entries",
      compareShowLess: "Collapse",
      kindAdded: "Added",
      kindRemoved: "Removed",
      kindChanged: "Changed",
      blockNotes: "Notes for designers",
      notesExplain: "Synthesised from the new preface change entries for design briefings and review checks; the standard text governs technical details.",
      notesPending: "Pending verification: no reliable full text is available to derive notes.",
      notesPendingNew: "The full text is not yet verified; confirm the published text before adopting a new standard.",
      notesPendingAbolished: "A withdrawn standard has no new edition; confirm the withdrawal basis and successor before updating design bases.",
      blockScope: "Scope of application",
      blockOfficial: "Official record",
      blockEvidence: "Sources and verification",
      published: "Published",
      effective: "Effective",
      filed: "Filed",
      repealed: "Withdrawn",
      filingNo: "Filing number",
      replaces: "Replaces",
      dept: "Approving authority",
      industryClass: "Industry class",
      standardKind: "Standard type",
      ccs: "Chinese classification (CCS)",
      ics: "International classification (ICS)",
      status: "Status",
      draftingUnits: "Drafting organisations",
      statusCurrent: "Current",
      statusSoon: "Not yet effective",
      statusAbolished: "Withdrawn",
      evidenceVerified: "Change entries come from the official public PDF of the new standard, \u201CForeword\u201D (verified {date}). The old-edition full text is not published on the official platform.",
      evidencePending: "This source currently provides official bibliographic records only; no reliable full text has been obtained.",
      caveatLabel: "Caution",
      detailLoading: "Loading the official record details\u2026",
      detailError: "The official record details are temporarily unavailable. Bibliographic data below comes from the list record; scope and drafting information remain pending verification.",
      detailRetry: "Reload details",
      footnote: "This page summarises public standards information. It does not replace the official standard text; status, dates and clauses follow the official release. Period filters use filing dates for new/revised industry standards and withdrawal dates for withdrawn ones; national standards and engineering-construction national standards use their announcement date. Update types follow the source status, \u201Creplaces\u201D field and any partial-revision notice. The digest refreshes on the first visit of each day, or immediately with \u201CRefresh now\u201D.",
      verifiedChanges: "{n} change entries",
      noChanges: "The new preface lists no specific change entries.",
      detailSectionScopeEmpty: "Pending verification: the official record detail is unavailable.",
      stageKbScan: "Scanning the knowledge base (SpecFlow)\u2026",
      stageKbFullScan: "Full knowledge-base rescan (SpecFlow)\u2026",
      stageOfficialQuery: "Querying the public standards source\u2026",
      stageKbMatching: "Updating knowledge-base matches\u2026",
      refreshFailed: "The public standards refresh failed: {message} (the previous snapshot is still shown).",
      kbKicker: "SpecFlow \xB7 local knowledge base",
      kbTitle: "Knowledge-base update alerts",
      kbDescription: "Read-only matching against the local \u65B0\u80FD\u6E90\u8BBE\u8BA1\u52A9\u624B (SpecFlow) knowledge base: alerts appear when an old standard replaced by a revised official record is already in the knowledge base.",
      kbConnected: "SpecFlow {version} connected",
      kbConnectedNoVersion: "SpecFlow connected",
      kbRescan: "Incremental rescan",
      kbFullRescan: "Full rescan",
      kbRescanShort: "Rescan",
      kbRescanning: "Scanning\u2026",
      kbRescanHelp: "\u201CRescan\u201D is incremental by default: it only re-checks new, metadata-changed or previously failed candidates and does not read unchanged Markdown (faster, saves tokens; no model is called). \u201CFull rescan\u201D re-reads all standard Markdown and recomputes hashes, so it can detect a content change even when metadata is unchanged; the cost is reading every standard document and taking longer (no model is called either).",
      kbStateOnline: "Connected",
      kbStateDegraded: "Connected (capability probe partly failed)",
      kbCompactOnline: "Connected \xB7 {codes} standard codes",
      kbCompactDegraded: "Connected (capability probe partly failed) \xB7 {codes} standard codes",
      kbDetailsSummary: "Scan details and notes",
      kbDetailsCounts: "ready {ready} \xB7 standards {standard} \xB7 codes {codes} \xB7 unrecognized {other} \xB7 error/not-ready {nonReady} \xB7 duplicate copies {duplicates}",
      kbDetailsDiff: "Last scan: added {added} \xB7 content changed {contentChanged} \xB7 removed {removed} \xB7 metadata changed {metadataChanged}",
      kbDetailsBaselineTag: "initial baseline",
      kbConnectedDegraded: "SpecFlow {version} connected (capability probe partly failed)",
      kbStateDisconnected: "Not running / cannot connect",
      kbStateTimeout: "Request timed out",
      kbStateNotFound: "Endpoint not found (404)",
      kbStateHttpError: "HTTP error",
      kbStateInvalidResponse: "Invalid response",
      kbStateApiError: "API error",
      kbStateInvalidConfig: "Invalid configuration",
      kbStateNetworkError: "Network error",
      kbStateNotScanned: "Not scanned yet",
      kbStateUnknown: "Unknown state",
      kbStateScanFailed: "Knowledge-base scan failed",
      kbOfflineTitle: "Knowledge-base scan did not complete",
      kbOfflineHint: "The latest knowledge-base ledger could not be obtained from the local \u65B0\u80FD\u6E90\u8BBE\u8BA1\u52A9\u624B (SpecFlow), so neither a \u201Cno hits\u201D nor a zero-alert state is shown. Confirm that SpecFlow is running and retry.",
      kbScanFailedTitle: "Knowledge-base scan did not complete (ledger error)",
      kbScanFailedHint: "SpecFlow may still be online, but reading or writing the local knowledge-base ledger failed, so this scan did not complete; the normal zero-alert or current-match state is not shown. Check the error and retry.",
      kbErrPhaseLedgerRead: "Ledger read failed",
      kbErrPhaseLedgerWrite: "Ledger write failed",
      kbNoLedgerTitle: "Knowledge base online, but local ledger unavailable",
      kbNoLedgerHint: "The knowledge-base ledger could not be read or saved this round, so matching cannot be confirmed; the normal zero-alert state is not shown. Check the error and rescan.",
      kbOfflineLast: "Previous successful scan: {time} \xB7 {ready} documents (standards {standard})",
      kbOfflineNoLedger: "No local knowledge-base ledger yet (the first scan did not complete).",
      kbOfflineEndpoint: "Address: {baseUrl}",
      kbOfflineError: "Detail: {message}",
      kbStats: "Knowledge base scanned: {ready} docs \xB7 standards {standard} ({codes} codes) \xB7 last change {changes}",
      kbStatsBaseline: "Knowledge base scanned: {ready} docs \xB7 standards {standard} ({codes} codes) \xB7 initial baseline",
      kbStatsDetail: "Duplicate copies {duplicates} \xB7 records without a standard code {other} \xB7 not-ready documents skipped {nonReady}",
      kbFingerprintLine: "Ledger fingerprint {fp} \xB7 scanned {time}",
      kbFingerprintChangedLine: "Ledger fingerprint {prev} \u2192 {fp} \xB7 scanned {time}",
      kbNoRemindersTitle: "No \u201Cold knowledge-base edition replaced by a new edition\u201D match",
      kbNoRemindersHint: "None of the replaced standard numbers in the current official revised records matched the knowledge-base ledger. Matching is an exact comparison of normalized standard numbers only.",
      kbNoRemindersShort: "Knowledge base scanned; no standard updates need attention.",
      kbScannedAtShort: "scanned {time}",
      kbPartialEmpty: "No old-edition alert matched this round, but the Markdown hash is missing or stale for {n} standard documents, so the knowledge-base scan is incomplete and the result is pending verification.",
      kbSameCountSummary: "{n} official records have the same edition already in the knowledge base (not update alerts).",
      kbReminderLead: "According to the official \u201CReplaces\u201D record, the new {newCode} replaces/updates old standard number(s) {codes}. The knowledge base holds a local copy of the old edition \u300A{oldTitle}\u300B; check whether design bases need updating.",
      kbReminderShortLead: "\u300A{oldTitle}\u300B has an update",
      kbReminderShortNew: "New: {code} {title}",
      kbReminderShortEffective: "Effective: {date}",
      kbReminderOldCodes: "Old standard number(s): {codes}",
      kbReminderCopies: "{n} old-edition copies in the knowledge base",
      kbViewCompare: "View comparison",
      kbOpenOfficial: "Official source",
      kbHashFailures: "Markdown hashes failed or are stale for {n} standard documents; related alerts may be incomplete (pending verification).",
      kbScanRpcError: "Knowledge-base scan request failed: {message}",
      kbPreviewOpen: "Show preview",
      kbPreviewLoading: "Loading Markdown preview\u2026",
      kbPreviewClose: "Collapse preview",
      kbPreviewError: "Markdown preview failed: {message}",
      kbPreviewMeta: "Preview of the first {shown} characters / {total} characters total (full text is not transferred).",
      kbPreviewVersion: "Preview fetched {time} \xB7 content hash {hash} \xB7 ledger scanned {scanTime}",
      kbOpenMarkdown: "Open old knowledge-base Markdown",
      kbDocId: "docId",
      kbGroupLabel: "Group",
      kbPagesLabel: "Pages",
      kbLastUpdated: "Last updated",
      kbHashLabel: "Content hash",
      kbHashStaleLabel: "previous fingerprint, pending re-check",
      kbHashMissing: "\u2014",
      kbOldSectionTitle: "Knowledge-base old edition",
      kbNoOldDoc: "No old edition of this standard was matched in the knowledge-base ledger (exact normalized-code match).",
      kbNoOldDocOffline: "The knowledge base is unavailable or its scan did not complete, so it is not possible to confirm whether an old edition exists.",
      kbStaleLedgerNote: "The knowledge base is unavailable or its scan did not complete; the matches below come from the previous successful ledger scan ({time}).",
      kbSameEditionTitle: "Same-edition standard documents in the knowledge base",
      kbUngrouped: "Ungrouped",
      kbBadgeOld: "Old edition in knowledge base",
      kbFocusAdjusted: "Filters (discipline, period, type or search) were cleared automatically so the matching official record and its comparison can be shown.",
      kbLedgerPath: "Local ledger: {path}",
      kbAuthorityNote: "Note: the knowledge base is a local copy, and its hash only identifies that copy\u2019s content. A match only says the standard number was replaced; it is not a formal standards conclusion. Rely on the official standard text."
    };
    const CSS = `
.su-page { box-sizing: border-box; height: 100%; min-height: 0; overflow-y: auto; overflow-x: hidden; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); }
.su-page *, .su-page *::before, .su-page *::after { box-sizing: border-box; }
.su-page button, .su-page input { font-family: inherit; }
.su-wrap { max-width: 1240px; margin: 0 auto; padding: 28px clamp(16px, 4vw, 48px) 48px; display: flex; flex-direction: column; gap: 16px; }
.su-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 14px 20px; }
.su-head-main { min-width: 0; flex: 1 1 420px; }
.su-kicker { font-size: 11px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--dsw-alias-brand-primary); }
.su-title { margin: 6px 0 8px; font-size: 24px; line-height: 1.3; font-weight: 600; letter-spacing: .005em; }
.su-lead { margin: 0; max-width: 720px; font-size: 13px; line-height: 1.7; color: var(--dsw-alias-label-secondary); }
.su-head-actions { display: flex; flex-wrap: wrap; gap: 8px; flex: 0 0 auto; }
.su-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1; cursor: pointer; white-space: nowrap; }
.su-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.su-btn:disabled { opacity: .55; cursor: default; }
.su-btn-primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.su-btn-primary:hover:not(:disabled) { color: var(--dsw-alias-bg-base); filter: brightness(1.06); }
.su-page button:focus-visible, .su-page a:focus-visible, .su-page input:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.su-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.su-meta .su-link { color: var(--dsw-alias-brand-primary); }
.su-boundary { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; padding: 9px 12px; border: 1px solid var(--dsw-alias-border-l1); border-left: 3px solid var(--dsw-alias-brand-primary); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, var(--dsw-alias-bg-layer-1)); font-size: 11.5px; line-height: 1.7; color: var(--dsw-alias-label-secondary); }
.su-boundary-label { flex: none; font-weight: 600; color: var(--dsw-alias-label-primary); }
.su-warning { border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 48%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent); color: var(--dsw-alias-label-primary); border-radius: 10px; padding: 9px 12px; font-size: 12.5px; line-height: 1.6; }
.su-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.su-stats-note { margin: -8px 2px 0; font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.su-stat { min-width: 0; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.su-stat-num { font-size: 26px; line-height: 1.1; font-weight: 600; font-variant-numeric: tabular-nums; }
.su-stat-label { margin-top: 5px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.su-stat[data-kind="new"] .su-stat-num { color: var(--dsw-alias-state-success-primary); }
.su-stat[data-kind="revised"] .su-stat-num { color: var(--dsw-alias-brand-primary); }
.su-stat[data-kind="abolished"] .su-stat-num { color: var(--dsw-alias-state-error-primary); }
.su-filters { display: flex; flex-direction: column; gap: 7px; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.su-filter-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-width: 0; }
.su-filter-name { flex: none; width: 32px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.su-filter-hint { margin-left: 2px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.su-chips { display: flex; flex-wrap: wrap; gap: 4px; }
.su-chip { border: 1px solid transparent; border-radius: 999px; padding: 4px 10px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; cursor: pointer; white-space: nowrap; }
.su-chip:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); color: var(--dsw-alias-label-primary); }
.su-chip[aria-pressed="true"] { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.su-search { flex: 1 1 180px; min-width: 120px; max-width: 300px; height: 30px; margin-left: auto; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 12.5px; }
.su-search::placeholder { color: var(--dsw-alias-label-secondary); opacity: .82; }
.su-results-line { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: 12px; color: var(--dsw-alias-label-secondary); padding: 0 2px; }
.su-layout { container-type: inline-size; display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px; }
.su-listcol { flex: 1 1 360px; min-width: 0; display: flex; flex-direction: column; gap: 14px; }
.su-detailcol { flex: 1 1 420px; min-width: 0; }
.su-day { margin-top: 3px; }
.su-day-head { display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px 8px; margin: 0 2px 6px; }
.su-day-label { margin: 0; font-size: 12.5px; line-height: 1.5; font-weight: 600; }
.su-day-weekday { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.su-day-count { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.su-day-rule { flex: 1 1 30px; height: 1px; background: var(--dsw-alias-border-l1); }
.su-items { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.su-item { display: flex; flex-direction: column; gap: 4px; width: 100%; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: inherit; text-align: left; font: inherit; cursor: pointer; }
.su-item:hover { border-color: var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, var(--dsw-alias-bg-layer-1)); }
.su-item[aria-pressed="true"] { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1)); box-shadow: inset 3px 0 0 var(--dsw-alias-brand-primary); }
.su-item-top { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 7px; min-width: 0; }
.su-code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.su-item-title { font-size: 13.5px; line-height: 1.5; font-weight: 500; }
.su-item-meta { display: flex; flex-wrap: wrap; gap: 3px 10px; font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.su-badge { display: inline-flex; align-items: center; flex: none; border: 1px solid transparent; border-radius: 999px; padding: 2px 7px; font-size: 10.5px; line-height: 1.45; font-weight: 500; white-space: nowrap; }
.su-badge-new { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 11%, transparent); }
.su-badge-revised { color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent); }
.su-badge-abolished { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 11%, transparent); }
.su-badge-pending { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 11%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 38%, transparent); }
.su-badge-verified { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 11%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 34%, transparent); }
.su-badge-neutral { color: var(--dsw-alias-label-secondary); border-color: var(--dsw-alias-border-l1); background: transparent; }
.su-badge-disc { color: var(--dsw-alias-label-secondary); border-color: var(--dsw-alias-border-l1); background: transparent; }
.su-badge-src { color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-label-secondary) 8%, transparent); }
.su-detail { position: sticky; top: 12px; max-height: calc(100vh - 24px); overflow-y: auto; padding: 16px 18px 20px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.su-detail-empty { color: var(--dsw-alias-label-secondary); }
.su-detail-top { min-width: 0; }
.su-detail-badges { display: flex; flex-wrap: wrap; gap: 5px 6px; align-items: center; }
.su-detail-code { margin-top: 8px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 12.5px; font-weight: 600; color: var(--dsw-alias-brand-primary); overflow-wrap: anywhere; }
.su-detail-title { margin: 5px 0 8px; font-size: 18px; line-height: 1.5; font-weight: 600; overflow-wrap: anywhere; }
.su-detail-links { display: flex; flex-wrap: wrap; gap: 5px 12px; font-size: 12px; line-height: 1.6; }
.su-link { color: var(--dsw-alias-brand-primary); text-decoration: none; overflow-wrap: anywhere; }
.su-link:hover { text-decoration: underline; }
.su-section { margin-top: 15px; padding-top: 13px; border-top: 1px solid var(--dsw-alias-border-l1); }
.su-section-title { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; margin: 0 0 7px; font-size: 12.5px; line-height: 1.5; font-weight: 600; letter-spacing: .01em; }
.su-section-note { margin: 0 0 8px; font-size: 11.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary); }
.su-prose { margin: 0; font-size: 12.5px; line-height: 1.78; overflow-wrap: anywhere; }
.su-pending { padding: 9px 11px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 42%, var(--dsw-alias-border-l1)); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 7%, transparent); font-size: 12px; line-height: 1.7; }
.su-pending-title { color: var(--dsw-alias-state-warn-primary); font-weight: 600; }
.su-neutral { padding: 9px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-base); font-size: 12px; line-height: 1.7; color: var(--dsw-alias-label-secondary); }
.su-neutral .su-badge { margin-right: 5px; }
.su-verified-line { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; margin-top: 7px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.su-notes { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; line-height: 1.7; }
.su-notes li::marker { color: var(--dsw-alias-brand-primary); }
.su-notes-pending { margin-top: 6px; font-size: 12px; }
.su-compare { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; overflow: hidden; background: var(--dsw-alias-bg-base); }
.su-change-item { padding: 9px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.su-change-item:last-child { border-bottom: 0; }
.su-change-text { margin: 0; font-size: 12px; line-height: 1.68; overflow-wrap: anywhere; }
.su-change-tag { display: inline-flex; margin-top: 5px; }
.su-more-row { display: flex; justify-content: center; margin-top: 9px; }
.su-more-row .su-btn { height: 28px; font-size: 12px; }
.su-load-more { display: flex; justify-content: center; padding: 4px 0 2px; }
.su-info-grid { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 5px 10px; margin: 0; font-size: 12px; line-height: 1.62; }
.su-info-grid dt { margin: 0; color: var(--dsw-alias-label-secondary); }
.su-info-grid dd { margin: 0; overflow-wrap: anywhere; }
.su-caveat-list { margin: 7px 0 0; padding-left: 17px; font-size: 11.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary); }
.su-caveat-label { font-weight: 600; color: var(--dsw-alias-state-warn-primary); }
.su-source-links { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 7px; font-size: 11.5px; line-height: 1.6; }
.su-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; min-height: 180px; padding: 26px 18px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 14px; text-align: center; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); }
.su-empty strong { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.su-empty p { margin: 0; max-width: 460px; font-size: 12.5px; line-height: 1.7; }
.su-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 11px; min-height: 260px; padding: 30px 18px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; text-align: center; background: var(--dsw-alias-bg-layer-1); }
.su-state strong { font-size: 14px; font-weight: 600; }
.su-state p { margin: 0; max-width: 500px; font-size: 12.5px; line-height: 1.7; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.su-spinner { width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary); animation: su-spin .8s linear infinite; }
@keyframes su-spin { to { transform: rotate(360deg); } }
.su-footnote { padding: 1px 2px 0; font-size: 11px; line-height: 1.7; color: var(--dsw-alias-label-secondary); }
.su-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.su-stage { display: flex; align-items: center; gap: 8px; padding: 8px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); font-size: 12.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.su-spinner-sm { width: 14px; height: 14px; border-width: 2px; flex: none; }
.su-kb { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px 16px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.su-kb-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px 18px; }
.su-kb-heading { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; min-width: 0; flex: 1 1 auto; }
.su-kb-kicker { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; font-weight: 600; color: var(--dsw-alias-brand-primary); }
.su-kb-title { margin: 0; font-size: 18px; line-height: 1.4; font-weight: 600; }
.su-kb-desc { margin: 0; max-width: 780px; font-size: 12.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary); }
.su-kb-help { margin: 0; max-width: 980px; font-size: 11.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary); }
.su-kb-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.su-kb-actions .su-btn { height: 28px; padding: 0 10px; font-size: 12px; }
.su-kb-state { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.su-kb-state-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--dsw-alias-state-success-primary); }
.su-kb-state[data-state="degraded"] .su-kb-state-dot { background: var(--dsw-alias-state-warn-primary); }
.su-kb-state[data-online="false"] .su-kb-state-dot { background: var(--dsw-alias-state-error-primary); }
.su-kb-stats { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-primary); }
.su-kb-stats-detail { font-size: 11.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.su-kb-meta { font-size: 11px; line-height: 1.6; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.su-kb-caveat { margin: 0; padding: 6px 8px; border-left: 2px solid var(--dsw-alias-border-l2); font-size: 11px; line-height: 1.65; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.su-kb-scope { margin: 0; font-size: 11.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.su-kb-details { border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 8px; }
.su-kb-details > summary { cursor: pointer; width: fit-content; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); user-select: none; }
.su-kb-details > summary:hover { color: var(--dsw-alias-brand-primary); }
.su-kb-details-body { display: flex; flex-direction: column; gap: 8px; padding-top: 9px; }
.su-kb-details-body .su-kb-desc { max-width: none; }
.su-kb-details-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.su-kb-details-actions .su-btn { height: 28px; padding: 0 10px; font-size: 12px; }
.su-kb-reminders { display: flex; flex-direction: column; gap: 8px; }
.su-kb-reminder { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 9px 14px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-left: 3px solid var(--dsw-alias-brand-primary); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, var(--dsw-alias-bg-base)); }
.su-kb-reminder-main { min-width: 0; flex: 1 1 360px; display: flex; flex-direction: column; gap: 4px; }
.su-kb-reminder-lead { margin: 0; font-size: 13px; line-height: 1.65; font-weight: 600; overflow-wrap: anywhere; }
.su-kb-reminder-new { margin: 0; font-size: 12.5px; line-height: 1.6; overflow-wrap: anywhere; }
.su-kb-reminder-meta { display: flex; flex-wrap: wrap; gap: 3px 10px; font-size: 11.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.su-kb-empty { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 3px 10px; padding: 10px 12px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 10px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.65; }
.su-kb-empty-time { font-size: 11px; line-height: 1.6; white-space: nowrap; }
.su-kb-empty strong { display: block; margin-bottom: 3px; color: var(--dsw-alias-label-primary); font-size: 13px; }
.su-kb-empty p { margin: 0; }
.su-kb-offline { padding: 10px 12px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l1)); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, transparent); font-size: 12.5px; line-height: 1.7; }
.su-kb-offline strong { display: block; margin-bottom: 3px; color: var(--dsw-alias-state-error-primary); }
.su-kb-offline p { margin: 3px 0 0; overflow-wrap: anywhere; }
.su-kb-toggle { border: 0; padding: 0; background: transparent; color: var(--dsw-alias-brand-primary); cursor: pointer; font: inherit; font-size: 11.5px; text-decoration: underline; }
.su-badge-kb { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); background: transparent; }
.su-kb-doc-list { display: flex; flex-direction: column; gap: 8px; }
.su-kb-doc { padding: 9px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-base); }
.su-kb-doc-title { margin: 0 0 5px; font-size: 12.5px; font-weight: 600; line-height: 1.6; overflow-wrap: anywhere; }
.su-kb-doc-grid { grid-template-columns: 74px minmax(0, 1fr); gap: 3px 8px; font-size: 11.5px; }
.su-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 11px; }
.su-kb-doc-links { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 12px; margin-top: 6px; font-size: 11.5px; line-height: 1.6; }
.su-kb-preview { margin: 7px 0 0; padding: 8px 9px; max-height: 300px; overflow: auto; white-space: pre-wrap; word-break: break-word; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.65; }
.su-kb-preview-note { margin: 5px 0 0; font-size: 11px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.su-section-highlight { border-radius: 10px; box-shadow: 0 0 0 2px var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, transparent); scroll-margin-top: 12px; }
@container (max-width: ${STACKED_MAX_WIDTH}px) { .su-detail { position: static; max-height: none; } }
@media (max-width: 640px) {
  .su-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .su-title { font-size: 21px; }
  .su-filter-name { width: 100%; }
  .su-search { max-width: none; margin-left: 0; flex-basis: 100%; }
  .su-info-grid { grid-template-columns: 82px minmax(0, 1fr); }
}
@media (prefers-reduced-motion: reduce) { .su-spinner { animation: none; } .su-page * { transition: none !important; scroll-behavior: auto !important; } }
`;
    function cx(...s) {
      return s.filter(Boolean).join(" ");
    }
    function fmtDay(ms) {
      if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return "";
      return new Date(ms + 8 * 60 * 60 * 1e3).toISOString().slice(0, 10);
    }
    function addDays(day, delta) {
      const p = day.split("-").map(Number);
      return new Date(Date.UTC(p[0], p[1] - 1, p[2]) + delta * 864e5).toISOString().slice(0, 10);
    }
    function currentLang() {
      try {
        return typeof document !== "undefined" && document.documentElement.lang || void 0;
      } catch {
        return void 0;
      }
    }
    function fmtTime(iso) {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso || "");
      try {
        return d.toLocaleString(currentLang(), { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
      } catch {
        return String(iso || "");
      }
    }
    function fmtDateTime(iso) {
      if (!iso) return "\u2014";
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso);
      try {
        return d.toLocaleString(currentLang(), { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
      } catch {
        return String(iso);
      }
    }
    function weekdayOf(day) {
      if (!day) return "";
      try {
        return new Intl.DateTimeFormat(currentLang(), { weekday: "short", timeZone: "UTC" }).format(/* @__PURE__ */ new Date(day + "T00:00:00Z"));
      } catch {
        return "";
      }
    }
    function SidebarIcon({ size }) {
      const s = typeof size === "number" && size > 0 ? size : 18;
      return /* @__PURE__ */ h("svg", { width: s, height: s, viewBox: "0 0 36 36", fill: "none", "aria-hidden": "true", focusable: "false", style: { display: "block", flex: "none" } }, /* @__PURE__ */ h("path", { d: "M9.3 4.6h11.1l8 8.1V29.8a1.6 1.6 0 0 1-1.6 1.6H9.3a1.6 1.6 0 0 1-1.6-1.6V6.2a1.6 1.6 0 0 1 1.6-1.6Z", stroke: "currentColor", strokeWidth: "1.8", strokeLinejoin: "round" }), /* @__PURE__ */ h("path", { d: "M20.2 4.8v6.2a1.6 1.6 0 0 0 1.6 1.6h6.2", stroke: "currentColor", strokeWidth: "1.8", strokeLinejoin: "round" }), /* @__PURE__ */ h("path", { d: "M18.7 14.2 13.9 21h3.7l-1 5.2 5-7.1h-3.8l.9-4.9Z", fill: "currentColor" }), /* @__PURE__ */ h("path", { d: "M12.5 29.3h8.6", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round" }));
    }
    function typeLabel(t, type) {
      return type === "new" ? t("typeNew") : type === "revised" ? t("typeRevised") : t("typeAbolished");
    }
    function hasVerifiedContent(v) {
      if (!v || v.pendingReason) return false;
      const hasChanges = Array.isArray(v.changes) && v.changes.length > 0;
      const hasSummary = typeof v.summary === "string" && v.summary.trim() !== "";
      return hasChanges || hasSummary;
    }
    function disciplineLabel(t, id) {
      return id === "electrical" ? t("specialtyElectrical") : id === "civil" ? t("specialtyCivil") : t("specialtyGeneral");
    }
    function sourceLabelFor(t, source) {
      return source === "gb" ? t("sourceGb") : source === "mohurd" ? t("sourceMohurd") : t("sourceHbba");
    }
    function ChangeTypeBadge({ type, t }) {
      return /* @__PURE__ */ h("span", { className: cx("su-badge", type === "new" ? "su-badge-new" : type === "revised" ? "su-badge-revised" : "su-badge-abolished") }, typeLabel(t, type));
    }
    function DisciplineBadge({ id, t }) {
      return /* @__PURE__ */ h("span", { className: "su-badge su-badge-disc" }, disciplineLabel(t, id));
    }
    function Choice({ active, onClick, children }) {
      return /* @__PURE__ */ h("button", { type: "button", className: "su-chip", "aria-pressed": active ? "true" : "false", onClick }, children);
    }
    function StatCard({ kind, value, label }) {
      return /* @__PURE__ */ h("div", { className: "su-stat", "data-kind": kind }, /* @__PURE__ */ h("div", { className: "su-stat-num" }, value), /* @__PURE__ */ h("div", { className: "su-stat-label" }, label));
    }
    function LoadingState({ title, hint }) {
      return /* @__PURE__ */ h("div", { className: "su-state", role: "status", "aria-live": "polite" }, /* @__PURE__ */ h("div", { className: "su-spinner", "aria-hidden": "true" }), /* @__PURE__ */ h("strong", null, title), /* @__PURE__ */ h("p", null, hint));
    }
    function ErrorState({ t, message, onRetry }) {
      return /* @__PURE__ */ h("div", { className: "su-state", role: "alert" }, /* @__PURE__ */ h("strong", null, t("loadError")), /* @__PURE__ */ h("p", null, t("loadErrorHint")), message ? /* @__PURE__ */ h("p", null, message) : null, /* @__PURE__ */ h("button", { type: "button", className: "su-btn", onClick: onRetry }, t("retry")));
    }
    const KB_STATE_KEYS = {
      online: "kbStateOnline",
      degraded: "kbStateDegraded",
      disconnected: "kbStateDisconnected",
      timeout: "kbStateTimeout",
      "not-found": "kbStateNotFound",
      "http-error": "kbStateHttpError",
      "invalid-response": "kbStateInvalidResponse",
      "api-error": "kbStateApiError",
      "invalid-config": "kbStateInvalidConfig",
      "network-error": "kbStateNetworkError",
      "not-scanned": "kbStateNotScanned",
      "scan-failed": "kbStateScanFailed"
    };
    function kbStateLabel(t, state) {
      return t(KB_STATE_KEYS[state] || "kbStateUnknown");
    }
    function stageTextFor(t, busy, stage) {
      if (!busy) return "";
      if (stage === "kb") return busy === "kb-full" ? t("stageKbFullScan") : t("stageKbScan");
      if (stage === "official") return t("stageOfficialQuery");
      if (stage === "match") return t("stageKbMatching");
      return "";
    }
    function KbDocList({ docs, t, kbBaseUrl, preview, onPreviewDoc, onClosePreview }) {
      return /* @__PURE__ */ h("div", { className: "su-kb-doc-list" }, docs.map((doc) => {
        const active = !!(preview && preview.docId === doc.docId);
        const hash = doc.contentHashShort || t("kbHashMissing");
        const group = doc.groupName || (doc.groupId ? doc.groupId : t("kbUngrouped"));
        const mdHref = kbBaseUrl ? `${kbBaseUrl}/api/v1/documents/${encodeURIComponent(doc.docId)}/markdown` : null;
        return /* @__PURE__ */ h("div", { className: "su-kb-doc", key: doc.docId }, /* @__PURE__ */ h("p", { className: "su-kb-doc-title" }, doc.title), /* @__PURE__ */ h("dl", { className: "su-info-grid su-kb-doc-grid" }, /* @__PURE__ */ h("dt", null, t("kbDocId")), /* @__PURE__ */ h("dd", { className: "su-mono" }, doc.docId), /* @__PURE__ */ h("dt", null, t("kbGroupLabel")), /* @__PURE__ */ h("dd", null, group), /* @__PURE__ */ h("dt", null, t("kbPagesLabel")), /* @__PURE__ */ h("dd", null, doc.pages), /* @__PURE__ */ h("dt", null, t("kbLastUpdated")), /* @__PURE__ */ h("dd", null, fmtDateTime(doc.updatedAt)), /* @__PURE__ */ h("dt", null, t("kbHashLabel")), /* @__PURE__ */ h("dd", { className: "su-mono" }, hash, doc.hashState === "stale" ? ` \xB7 ${t("kbHashStaleLabel")}` : "")), /* @__PURE__ */ h("div", { className: "su-kb-doc-links" }, mdHref ? /* @__PURE__ */ h("a", { className: "su-link", href: mdHref, target: "_blank", rel: "noreferrer noopener" }, t("kbOpenMarkdown"), " \u2197") : null, /* @__PURE__ */ h("button", { type: "button", className: "su-kb-toggle", "aria-expanded": active ? "true" : "false", onClick: active ? onClosePreview : () => onPreviewDoc(doc.docId) }, active ? t("kbPreviewClose") : t("kbPreviewOpen"))), active && preview.loading ? /* @__PURE__ */ h("p", { className: "su-kb-preview-note" }, t("kbPreviewLoading")) : null, active && preview.error ? /* @__PURE__ */ h("div", { className: "su-pending" }, /* @__PURE__ */ h("span", { className: "su-pending-title" }, t("pendingBadge")), " ", t("kbPreviewError", { message: preview.error })) : null, active && preview.data ? /* @__PURE__ */ h(React.Fragment, null, /* @__PURE__ */ h("pre", { className: "su-kb-preview" }, preview.data.preview, preview.data.truncated ? "\n\u2026" : ""), /* @__PURE__ */ h("p", { className: "su-kb-preview-note" }, t("kbPreviewMeta", { shown: preview.data.preview.length, total: preview.data.totalChars })), /* @__PURE__ */ h("p", { className: "su-kb-preview-note" }, t("kbPreviewVersion", {
          time: fmtTime(preview.data.fetchedAt),
          hash: preview.data.contentHashShort || doc.contentHashShort || t("kbHashMissing"),
          scanTime: preview.data.ledgerScannedAt ? fmtTime(preview.data.ledgerScannedAt) : t("kbHashMissing")
        }))) : null);
      }));
    }
    function KbReminderSection({ t, kb, busy, kbScanError, onRescan, onFullRescan, onViewReminder }) {
      const [detailsOpen, setDetailsOpen] = React.useState(false);
      const status = kb && kb.status ? kb.status : { state: "not-scanned", error: null };
      const state = status.state || "not-scanned";
      const online = state === "online" || state === "degraded";
      const summary = kb && kb.summary ? kb.summary : null;
      const counts = summary && summary.counts ? summary.counts : null;
      const reminders = kb && Array.isArray(kb.reminders) ? kb.reminders : [];
      const hasLedger = !!(summary && summary.exists && counts);
      const statusWarnings = Array.isArray(status.warnings) ? status.warnings.map((w) => w && typeof w === "object" ? w.message || w.code || "" : String(w ?? "")).filter(Boolean) : [];
      const summaryWarnings = summary && Array.isArray(summary.warnings) ? summary.warnings : [];
      const hasHashFailures = !!(counts && counts.hashFailures > 0);
      const codeCount = counts && Number.isFinite(Number(counts.uniqueStandardCodes)) ? Number(counts.uniqueStandardCodes) : null;
      const stateText = state === "online" ? codeCount !== null ? t("kbCompactOnline", { codes: codeCount }) : t("kbStateOnline") : state === "degraded" ? codeCount !== null ? t("kbCompactDegraded", { codes: codeCount }) : t("kbStateDegraded") : kbStateLabel(t, state);
      const statusErrorMessage = status.error && status.error.message ? status.error.message : "";
      const errorPhase = status.error && status.error.phase;
      const phaseLabel = errorPhase === "ledger-read" ? t("kbErrPhaseLedgerRead") : errorPhase === "ledger-write" ? t("kbErrPhaseLedgerWrite") : "";
      const offlineDetail = phaseLabel ? `${phaseLabel}\uFF1A${statusErrorMessage || kbStateLabel(t, state)}` : statusErrorMessage || kbStateLabel(t, state);
      const showKbScanError = !!kbScanError && kbScanError !== statusErrorMessage;
      const showVisibleWarning = online && hasLedger && (state === "degraded" || hasHashFailures || statusWarnings.length > 0 || summaryWarnings.length > 0);
      const connectionBits = ["SpecFlow", status.version, status.baseUrl].filter(Boolean).join(" \xB7 ");
      const detailsBody = detailsOpen ? /* @__PURE__ */ h("div", { className: "su-kb-details-body" }, /* @__PURE__ */ h("p", { className: "su-kb-desc" }, t("kbDescription")), hasLedger ? /* @__PURE__ */ h(React.Fragment, null, /* @__PURE__ */ h("div", { className: "su-kb-stats" }, t("kbDetailsCounts", {
        ready: counts.readyDocuments || 0,
        standard: counts.standardDocuments || 0,
        codes: counts.uniqueStandardCodes || 0,
        other: counts.nonStandardDocuments || 0,
        nonReady: counts.nonReadySkipped || 0,
        duplicates: counts.duplicateStandardDocuments || 0
      })), /* @__PURE__ */ h("div", { className: "su-kb-meta" }, t("kbDetailsDiff", {
        added: counts.added || 0,
        contentChanged: counts.contentChanged || 0,
        removed: counts.removed || 0,
        metadataChanged: counts.metadataChanged || 0
      }), summary.baseline ? ` \xB7 ${t("kbDetailsBaselineTag")}` : ""), /* @__PURE__ */ h("div", { className: "su-kb-meta" }, summary.previousFingerprint && summary.previousFingerprint !== summary.fingerprint ? t("kbFingerprintChangedLine", { prev: String(summary.previousFingerprint).slice(0, 12), fp: String(summary.fingerprint || "").slice(0, 12), time: fmtTime(summary.scannedAt) }) : t("kbFingerprintLine", { fp: String(summary.fingerprint || "").slice(0, 12), time: fmtTime(summary.scannedAt) })), kb && kb.matchSummary && kb.matchSummary.sameCodeItems > 0 ? /* @__PURE__ */ h("div", { className: "su-kb-meta" }, t("kbSameCountSummary", { n: kb.matchSummary.sameCodeItems })) : null) : null, kb && kb.ledgerPath ? /* @__PURE__ */ h("div", { className: "su-kb-meta" }, t("kbLedgerPath", { path: kb.ledgerPath })) : null, connectionBits ? /* @__PURE__ */ h("div", { className: "su-kb-meta" }, connectionBits) : null, /* @__PURE__ */ h("p", { className: "su-kb-help" }, t("kbRescanHelp")), /* @__PURE__ */ h("div", { className: "su-kb-details-actions" }, /* @__PURE__ */ h("button", { type: "button", className: "su-btn", onClick: onRescan, disabled: !!busy }, busy === "kb" ? t("kbRescanning") : t("kbRescan")), /* @__PURE__ */ h("button", { type: "button", className: "su-btn", onClick: onFullRescan, disabled: !!busy }, busy === "kb-full" ? t("kbRescanning") : t("kbFullRescan"))), /* @__PURE__ */ h("p", { className: "su-kb-scope" }, t("boundaryDetail")), /* @__PURE__ */ h("p", { className: "su-kb-caveat" }, t("kbAuthorityNote"))) : null;
      return /* @__PURE__ */ h("section", { className: "su-kb", "aria-labelledby": "su-kb-title" }, /* @__PURE__ */ h("div", { className: "su-kb-head" }, /* @__PURE__ */ h("div", { className: "su-kb-heading" }, /* @__PURE__ */ h("h2", { className: "su-kb-title", id: "su-kb-title" }, t("kbTitle")), /* @__PURE__ */ h("span", { className: "su-kb-state", "data-state": state, "data-online": online ? "true" : "false" }, /* @__PURE__ */ h("span", { className: "su-kb-state-dot", "aria-hidden": "true" }), stateText)), /* @__PURE__ */ h("div", { className: "su-kb-actions" }, /* @__PURE__ */ h("button", { type: "button", className: "su-btn", onClick: onRescan, disabled: !!busy }, busy === "kb" ? t("kbRescanning") : t("kbRescanShort")))), showKbScanError ? /* @__PURE__ */ h("div", { className: "su-warning", role: "status" }, t("kbScanRpcError", { message: kbScanError })) : null, statusWarnings.map((w, i) => /* @__PURE__ */ h("div", { className: "su-warning", role: "status", key: "status-warning-" + i }, w)), state === "degraded" && statusWarnings.length === 0 && status.error ? /* @__PURE__ */ h("div", { className: "su-warning", role: "status" }, status.error.message) : null, !online ? /* @__PURE__ */ h("div", { className: "su-kb-offline", role: "alert" }, /* @__PURE__ */ h("strong", null, state === "scan-failed" ? t("kbScanFailedTitle") : t("kbOfflineTitle")), /* @__PURE__ */ h("p", null, state === "scan-failed" ? t("kbScanFailedHint") : t("kbOfflineHint")), /* @__PURE__ */ h("p", null, t("kbOfflineError", { message: offlineDetail })), status.baseUrl ? /* @__PURE__ */ h("p", { className: "su-kb-meta" }, t("kbOfflineEndpoint", { baseUrl: status.baseUrl })) : null, hasLedger ? /* @__PURE__ */ h("p", { className: "su-kb-meta" }, t("kbOfflineLast", { time: fmtTime(summary.scannedAt), ready: counts.readyDocuments || 0, standard: counts.standardDocuments || 0 })) : /* @__PURE__ */ h("p", { className: "su-kb-meta" }, t("kbOfflineNoLedger"))) : /* @__PURE__ */ h(React.Fragment, null, summaryWarnings.map((w, i) => /* @__PURE__ */ h("div", { className: "su-warning", role: "status", key: i }, w && w.message ? w.message : String(w))), hasHashFailures ? /* @__PURE__ */ h("div", { className: "su-warning", role: "status" }, t("kbHashFailures", { n: counts.hashFailures })) : null, showVisibleWarning ? /* @__PURE__ */ h("div", { className: "su-kb-meta" }, t("kbOfflineLast", { time: fmtTime(summary.scannedAt), ready: counts.readyDocuments || 0, standard: counts.standardDocuments || 0 })) : null, !hasLedger ? /* @__PURE__ */ h("div", { className: "su-kb-offline", role: "alert" }, /* @__PURE__ */ h("strong", null, t("kbNoLedgerTitle")), /* @__PURE__ */ h("p", null, t("kbNoLedgerHint"))) : null, hasLedger && reminders.length > 0 ? /* @__PURE__ */ h("div", { className: "su-kb-reminders" }, reminders.map((rem) => /* @__PURE__ */ h("article", { className: "su-kb-reminder", key: rem.id }, /* @__PURE__ */ h("div", { className: "su-kb-reminder-main" }, /* @__PURE__ */ h("p", { className: "su-kb-reminder-lead" }, t("kbReminderShortLead", { oldTitle: rem.oldTitle })), /* @__PURE__ */ h("p", { className: "su-kb-reminder-new" }, t("kbReminderShortNew", { code: rem.officialCode, title: rem.officialTitle })), fmtDay(rem.effectiveAt) ? /* @__PURE__ */ h("p", { className: "su-kb-reminder-meta" }, t("kbReminderShortEffective", { date: fmtDay(rem.effectiveAt) })) : null), /* @__PURE__ */ h("button", { type: "button", className: "su-btn su-btn-primary", onClick: () => onViewReminder(rem) }, t("kbViewCompare"))))) : null, hasLedger && reminders.length === 0 ? hasHashFailures ? /* @__PURE__ */ h("div", { className: "su-pending" }, /* @__PURE__ */ h("span", { className: "su-pending-title" }, t("pendingBadge")), " ", t("kbPartialEmpty", { n: counts.hashFailures })) : /* @__PURE__ */ h("div", { className: "su-kb-empty" }, /* @__PURE__ */ h("span", null, t("kbNoRemindersShort")), /* @__PURE__ */ h("span", { className: "su-kb-empty-time" }, t("kbScannedAtShort", { time: fmtTime(summary.scannedAt) }))) : null), /* @__PURE__ */ h(
        "details",
        {
          className: "su-kb-details",
          open: detailsOpen,
          onToggle: (event) => {
            const next = !!event.currentTarget.open;
            setDetailsOpen((prev) => prev === next ? prev : next);
          }
        },
        /* @__PURE__ */ h(
          "summary",
          {
            "aria-expanded": detailsOpen ? "true" : "false",
            onClick: (event) => {
              event.preventDefault();
              setDetailsOpen((open) => !open);
            }
          },
          t("kbDetailsSummary")
        ),
        detailsBody
      ));
    }
    function EmptyDetail({ t }) {
      return /* @__PURE__ */ h("aside", { className: "su-detail su-detail-empty", "aria-label": t("detailAria") }, /* @__PURE__ */ h("div", { className: "su-empty", style: { border: 0, minHeight: 160, padding: 8, background: "transparent" } }, /* @__PURE__ */ h("strong", null, t("detailEmptyTitle")), /* @__PURE__ */ h("p", null, t("detailEmptyHint"))));
    }
    function InfoRow({ label, children }) {
      return /* @__PURE__ */ h(React.Fragment, null, /* @__PURE__ */ h("dt", null, label), /* @__PURE__ */ h("dd", null, children));
    }
    function DetailPanel({ item, t, detailState, onRetryDetail, showAllChanges, onToggleChanges, kb, preview, onPreviewDoc, onClosePreview, compareRef, highlightCompare }) {
      if (!item) return /* @__PURE__ */ h(EmptyDetail, { t });
      const v = item.verified;
      const verified = hasVerifiedContent(v);
      const dState = detailState && detailState.pk === item.pk ? detailState : { loading: true, data: null, error: null };
      const d = dState.data || {};
      const kbStatus = kb && kb.status ? kb.status : null;
      const kbOnline = !!kbStatus && (kbStatus.state === "online" || kbStatus.state === "degraded");
      const kbSummary = kb && kb.summary ? kb.summary : null;
      const kbStale = !kbOnline && !!(kbSummary && kbSummary.exists);
      const kbBaseUrl = kbStatus && kbStatus.baseUrl ? kbStatus.baseUrl : null;
      const kbMatch = kb && kb.byOfficialPk ? kb.byOfficialPk[item.pk] : null;
      const oldKbDocs = kbMatch && Array.isArray(kbMatch.oldDocs) ? kbMatch.oldDocs : [];
      const sameKbDocs = kbMatch && Array.isArray(kbMatch.sameDocs) ? kbMatch.sameDocs : [];
      const now = Date.now();
      const soon = item.changeType !== "abolished" && item.effectiveAt && item.effectiveAt > now;
      const statusText = item.changeType === "abolished" ? t("statusAbolished") : soon ? t("statusSoon") : t("statusCurrent");
      const changes = v && Array.isArray(v.changes) ? v.changes : [];
      const hasChanges = changes.length > 0;
      const VISIBLE_CHANGES = 5;
      const changesShown = showAllChanges ? changes : changes.slice(0, VISIBLE_CHANGES);
      const notes = v && Array.isArray(v.notes) ? v.notes : [];
      const hasNotes = notes.length > 0;
      const compareBlock = item.changeType !== "revised" ? /* @__PURE__ */ h("div", { className: "su-neutral" }, /* @__PURE__ */ h("span", { className: "su-badge su-badge-neutral" }, t("notApplicableBadge")), item.changeType === "new" ? t("compareNotApplicableNew") : t("compareNotApplicableAbolished")) : hasChanges ? /* @__PURE__ */ h(React.Fragment, null, /* @__PURE__ */ h("p", { className: "su-section-note" }, t("compareExplain")), /* @__PURE__ */ h("div", { className: "su-compare" }, changesShown.map((c, i) => /* @__PURE__ */ h("div", { className: "su-change-item", key: i }, /* @__PURE__ */ h("p", { className: "su-change-text" }, c.text), /* @__PURE__ */ h("span", { className: "su-badge su-badge-pending su-change-tag" }, t("compareOldPending"))))), changes.length > VISIBLE_CHANGES ? /* @__PURE__ */ h("div", { className: "su-more-row" }, /* @__PURE__ */ h("button", { type: "button", className: "su-btn", onClick: onToggleChanges }, showAllChanges ? t("compareShowLess") : t("compareShowAll", { n: changes.length }))) : null) : /* @__PURE__ */ h("div", { className: "su-pending" }, /* @__PURE__ */ h("span", { className: "su-pending-title" }, t("pendingBadge")), " ", v && v.pendingReason ? v.pendingReason : t("comparePending"));
      const summaryBlock = item.changeType === "revised" && verified && v.summary ? /* @__PURE__ */ h(React.Fragment, null, /* @__PURE__ */ h("p", { className: "su-prose" }, v.summary), /* @__PURE__ */ h("div", { className: "su-verified-line" }, /* @__PURE__ */ h("span", { className: "su-badge su-badge-verified" }, t("verifiedBadge")), /* @__PURE__ */ h("span", null, v.verifiedAt), hasChanges ? /* @__PURE__ */ h("span", null, t("verifiedChanges", { n: changes.length })) : null)) : item.changeType === "revised" ? /* @__PURE__ */ h("div", { className: "su-pending" }, /* @__PURE__ */ h("span", { className: "su-pending-title" }, t("pendingBadge")), " ", v && v.pendingReason ? v.pendingReason : t("summaryPending")) : /* @__PURE__ */ h("div", { className: "su-pending" }, /* @__PURE__ */ h("span", { className: "su-pending-title" }, t("pendingBadge")), " ", item.changeType === "new" ? t("summaryNew") : t("summaryAbolished"));
      const notesBlock = verified && hasNotes ? /* @__PURE__ */ h(React.Fragment, null, /* @__PURE__ */ h("p", { className: "su-section-note" }, t("notesExplain")), /* @__PURE__ */ h("ul", { className: "su-notes" }, notes.map((note, i) => /* @__PURE__ */ h("li", { key: i }, note)))) : item.changeType === "revised" && v && (v.pendingReason || hasNotes) ? /* @__PURE__ */ h("div", { className: "su-pending" }, /* @__PURE__ */ h("div", null, /* @__PURE__ */ h("span", { className: "su-pending-title" }, t("pendingBadge")), " ", v.pendingReason || t("notesPending")), hasNotes ? /* @__PURE__ */ h("ul", { className: "su-notes su-notes-pending" }, notes.map((note, i) => /* @__PURE__ */ h("li", { key: i }, note))) : null) : /* @__PURE__ */ h("div", { className: "su-pending" }, /* @__PURE__ */ h("span", { className: "su-pending-title" }, t("pendingBadge")), " ", item.changeType === "new" ? t("notesPendingNew") : item.changeType === "abolished" ? t("notesPendingAbolished") : t("notesPending"));
      return /* @__PURE__ */ h("aside", { className: "su-detail", "aria-label": t("detailAria") }, /* @__PURE__ */ h("div", { className: "su-detail-top" }, /* @__PURE__ */ h("div", { className: "su-detail-badges" }, /* @__PURE__ */ h(ChangeTypeBadge, { type: item.changeType, t }), /* @__PURE__ */ h("span", { className: "su-badge su-badge-src" }, sourceLabelFor(t, item.source)), (item.disciplines || []).map((id) => /* @__PURE__ */ h(DisciplineBadge, { key: id, id, t })), item.eventDay ? /* @__PURE__ */ h("span", { className: "su-badge su-badge-disc" }, item.eventDay) : null), /* @__PURE__ */ h("div", { className: "su-detail-code" }, item.code), /* @__PURE__ */ h("h2", { className: "su-detail-title" }, item.title), /* @__PURE__ */ h("div", { className: "su-detail-links" }, /* @__PURE__ */ h("a", { className: "su-link", href: item.detailUrl, target: "_blank", rel: "noreferrer noopener" }, t("officialDetail"), " \u2197"), d.fullTextAvailable ? /* @__PURE__ */ h("a", { className: "su-link", href: item.onlineUrl, target: "_blank", rel: "noreferrer noopener" }, t("officialFullText"), " \u2197") : null, v && v.pdfUrl ? /* @__PURE__ */ h("a", { className: "su-link", href: v.pdfUrl, target: "_blank", rel: "noreferrer noopener" }, t("officialPdf"), " \u2197") : null)), /* @__PURE__ */ h("section", { className: "su-section" }, /* @__PURE__ */ h("h3", { className: "su-section-title" }, t("blockSummary")), summaryBlock), /* @__PURE__ */ h("section", { className: cx("su-section", highlightCompare ? "su-section-highlight" : ""), ref: compareRef }, /* @__PURE__ */ h("h3", { className: "su-section-title" }, t("blockCompare")), compareBlock), /* @__PURE__ */ h("section", { className: "su-section" }, /* @__PURE__ */ h("h3", { className: "su-section-title" }, t("blockNotes")), notesBlock), /* @__PURE__ */ h("section", { className: "su-section" }, /* @__PURE__ */ h("h3", { className: "su-section-title" }, t("kbOldSectionTitle")), kbStale ? /* @__PURE__ */ h("div", { className: "su-pending" }, /* @__PURE__ */ h("span", { className: "su-pending-title" }, t("pendingBadge")), " ", t("kbStaleLedgerNote", { time: fmtTime(kbSummary.scannedAt) })) : null, oldKbDocs.length > 0 ? /* @__PURE__ */ h(KbDocList, { docs: oldKbDocs, t, kbBaseUrl, preview, onPreviewDoc, onClosePreview }) : kbStale ? null : /* @__PURE__ */ h("p", { className: "su-section-note" }, kbOnline ? t("kbNoOldDoc") : t("kbNoOldDocOffline")), sameKbDocs.length > 0 ? /* @__PURE__ */ h(React.Fragment, null, /* @__PURE__ */ h("p", { className: "su-section-note", style: { marginTop: 9, marginBottom: 6 } }, t("kbSameEditionTitle"), " \xB7 ", sameKbDocs.length), /* @__PURE__ */ h(KbDocList, { docs: sameKbDocs, t, kbBaseUrl, preview, onPreviewDoc, onClosePreview })) : null), /* @__PURE__ */ h("section", { className: "su-section" }, /* @__PURE__ */ h("h3", { className: "su-section-title" }, t("blockScope")), dState.loading ? /* @__PURE__ */ h("p", { className: "su-section-note" }, t("detailLoading")) : dState.error ? /* @__PURE__ */ h("div", { className: "su-pending" }, /* @__PURE__ */ h("span", { className: "su-pending-title" }, t("pendingBadge")), " ", t("detailError")) : /* @__PURE__ */ h("p", { className: "su-prose" }, d.scope || "\u2014")), /* @__PURE__ */ h("section", { className: "su-section" }, /* @__PURE__ */ h("h3", { className: "su-section-title" }, t("blockOfficial")), /* @__PURE__ */ h("dl", { className: "su-info-grid" }, /* @__PURE__ */ h(InfoRow, { label: t("published") }, fmtDay(item.issuedAt) || "\u2014"), /* @__PURE__ */ h(InfoRow, { label: t("effective") }, fmtDay(item.effectiveAt) || "\u2014", soon ? /* @__PURE__ */ h("span", null, " \xB7 ", t("soon")) : null), item.changeType === "abolished" ? /* @__PURE__ */ h(InfoRow, { label: t("repealed") }, fmtDay(item.repealedAt) || fmtDay(item.eventDate) || "\u2014") : /* @__PURE__ */ h(InfoRow, { label: t("filed") }, fmtDay(item.filedAt) || "\u2014"), item.replaceCodes ? /* @__PURE__ */ h(InfoRow, { label: t("replaces") }, item.replaceCodes) : null, /* @__PURE__ */ h(InfoRow, { label: t("status") }, statusText), /* @__PURE__ */ h(InfoRow, { label: t("dept") }, d.approver || item.department || "\u2014"), d.standardKind ? /* @__PURE__ */ h(InfoRow, { label: t("standardKind") }, d.standardKind) : null, d.industryClass ? /* @__PURE__ */ h(InfoRow, { label: t("industryClass") }, d.industryClass) : null, d.ccs || d.ics ? /* @__PURE__ */ h(InfoRow, { label: "CCS / ICS" }, [d.ccs, d.ics].filter(Boolean).join(" / ") || "\u2014") : null, d.filingNo || item.recordNo ? /* @__PURE__ */ h(InfoRow, { label: t("filingNo") }, d.filingNo || item.recordNo) : null, d.draftingUnits ? /* @__PURE__ */ h(InfoRow, { label: t("draftingUnits") }, d.draftingUnits) : null), dState.loading ? /* @__PURE__ */ h("p", { className: "su-section-note", style: { marginTop: 8 } }, t("detailLoading")) : null, dState.error ? /* @__PURE__ */ h("p", { className: "su-section-note", style: { marginTop: 8 } }, t("detailError"), " ", /* @__PURE__ */ h("button", { type: "button", className: "su-link", style: { border: 0, padding: 0, background: "transparent", cursor: "pointer", font: "inherit" }, onClick: onRetryDetail }, t("detailRetry"))) : null), /* @__PURE__ */ h("section", { className: "su-section" }, /* @__PURE__ */ h("h3", { className: "su-section-title" }, t("blockEvidence")), /* @__PURE__ */ h("p", { className: "su-section-note" }, verified ? t("evidenceVerified", { date: v.verifiedAt }) : t("evidencePending")), v && Array.isArray(v.caveats) && v.caveats.length > 0 ? /* @__PURE__ */ h("ul", { className: "su-caveat-list" }, v.caveats.map((c, i) => /* @__PURE__ */ h("li", { key: i }, /* @__PURE__ */ h("span", { className: "su-caveat-label" }, t("caveatLabel"), "\uFF1A"), c))) : null, /* @__PURE__ */ h("div", { className: "su-source-links" }, /* @__PURE__ */ h("a", { className: "su-link", href: item.detailUrl, target: "_blank", rel: "noreferrer noopener" }, t("officialDetail"), " \u2197"), v && v.pdfUrl ? /* @__PURE__ */ h("a", { className: "su-link", href: v.pdfUrl, target: "_blank", rel: "noreferrer noopener" }, t("officialPdf"), " \u2197") : null)));
    }
    function Page(props) {
      const t = props.t;
      const rpc = props.rpc;
      const goBack = props.goBack;
      const [snapshot, setSnapshot] = React.useState(null);
      const [busy, setBusy] = React.useState("initial");
      const [stage, setStage] = React.useState("kb");
      const [loadError, setLoadError] = React.useState(null);
      const [kbScanError, setKbScanError] = React.useState(null);
      const detailCacheRef = React.useRef(/* @__PURE__ */ new Map());
      const detailRef = React.useRef(null);
      const compareRef = React.useRef(null);
      const runIdRef = React.useRef(0);
      const initStartedRef = React.useRef(false);
      const previewSeqRef = React.useRef(0);
      const pendingFocusRef = React.useRef(null);
      const [specialty, setSpecialty] = React.useState("all");
      const [range, setRange] = React.useState("365");
      const [type, setType] = React.useState("all");
      const [query, setQuery] = React.useState("");
      const [selectedPk, setSelectedPk] = React.useState(null);
      const [visibleCount, setVisibleCount] = React.useState(20);
      const [showAllChanges, setShowAllChanges] = React.useState(false);
      const [detailState, setDetailState] = React.useState(null);
      const [detailTry, setDetailTry] = React.useState(0);
      const [previewState, setPreviewState] = React.useState(null);
      const [highlightPk, setHighlightPk] = React.useState(null);
      const [focusTick, setFocusTick] = React.useState(0);
      const [adjustNotice, setAdjustNotice] = React.useState(false);
      const loading = busy !== null;
      async function runFlow(kind) {
        const runId = ++runIdRef.current;
        setBusy(kind);
        setStage("kb");
        setLoadError(null);
        setKbScanError(null);
        try {
          let kbResult = null;
          try {
            kbResult = await rpc("kb-scan", { full: kind === "kb-full" });
          } catch (error) {
            if (runId === runIdRef.current) setKbScanError(error && error.message ? error.message : String(error));
          }
          if (runId !== runIdRef.current) return;
          if (kbResult && !kbResult.ok) {
            setKbScanError(kbResult.error && kbResult.error.message ? kbResult.error.message : "request failed");
          } else if (kbResult && kbResult.value && kbResult.value.ok === false && kbResult.value.error) {
            setKbScanError(kbResult.value.error.message || "knowledge-base scan failed");
          }
          const kbOnly = kind === "kb" || kind === "kb-full";
          setStage(kbOnly ? "match" : "official");
          let snapResult = null;
          try {
            snapResult = kbOnly ? await rpc("kb-match", {}) : await rpc("snapshot", { refresh: kind === "refresh" });
          } catch (error) {
            if (runId === runIdRef.current) setLoadError(error && error.message ? error.message : String(error));
          }
          if (runId !== runIdRef.current) return;
          if (snapResult && snapResult.ok) {
            setSnapshot(snapResult.value);
            setLoadError(null);
          } else if (snapResult) {
            setLoadError(snapResult.error && snapResult.error.message ? snapResult.error.message : "request failed");
          }
        } finally {
          if (runId === runIdRef.current) {
            setBusy(null);
            setStage("idle");
          }
        }
      }
      React.useEffect(() => {
        if (initStartedRef.current) return;
        initStartedRef.current = true;
        void runFlow("initial");
      }, []);
      const items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : [];
      const today = snapshot && typeof snapshot.today === "string" ? snapshot.today : "";
      const normalizedQuery = query.trim().toLowerCase();
      const cutoff = range === "all" || !today ? "" : addDays(today, -(Number(range) - 1));
      const baseFiltered = React.useMemo(() => {
        return items.filter((it) => {
          if (specialty !== "all" && !(it.disciplines || []).includes(specialty)) return false;
          if (cutoff && !(it.eventDay && it.eventDay >= cutoff)) return false;
          if (normalizedQuery) {
            const code = String(it.code || "").toLowerCase();
            const title = String(it.title || "").toLowerCase();
            if (!code.includes(normalizedQuery) && !title.includes(normalizedQuery)) return false;
          }
          return true;
        });
      }, [items, specialty, cutoff, normalizedQuery]);
      const filtered = React.useMemo(
        () => baseFiltered.filter((it) => type === "all" || it.changeType === type),
        [baseFiltered, type]
      );
      const groups = React.useMemo(() => {
        const out = [];
        for (const it of filtered) {
          const day = it.eventDay || "";
          const last = out[out.length - 1];
          if (!last || last.day !== day) out.push({ day, items: [it] });
          else last.items.push(it);
        }
        return out;
      }, [filtered]);
      const stats = React.useMemo(() => {
        const counts = { total: baseFiltered.length, new: 0, revised: 0, abolished: 0 };
        for (const it of baseFiltered) {
          if (it.changeType === "new") counts.new += 1;
          else if (it.changeType === "revised") counts.revised += 1;
          else if (it.changeType === "abolished") counts.abolished += 1;
        }
        return counts;
      }, [baseFiltered]);
      const selectedItem = React.useMemo(
        () => filtered.find((it) => it.pk === selectedPk) || null,
        [filtered, selectedPk]
      );
      React.useEffect(() => {
        if (filtered.length === 0) {
          if (selectedPk !== null) setSelectedPk(null);
          return;
        }
        if (!filtered.some((it) => it.pk === selectedPk)) setSelectedPk(filtered[0].pk);
      }, [filtered, selectedPk]);
      React.useEffect(() => {
        const pending = pendingFocusRef.current;
        if (pending) {
          pendingFocusRef.current = null;
          const index = filtered.findIndex((it) => it.pk === pending);
          if (index >= 0) {
            setVisibleCount(Math.max(20, index + 1));
            return;
          }
        }
        setVisibleCount(20);
      }, [specialty, range, type, query]);
      React.useEffect(() => {
        setShowAllChanges(false);
      }, [selectedPk]);
      React.useEffect(() => {
        if (!selectedItem) {
          setDetailState({ pk: null, loading: false, data: null, error: null });
          return;
        }
        const pk = selectedItem.pk;
        const cached = detailCacheRef.current.get(pk);
        if (cached && cached.day === today) {
          setDetailState({ pk, loading: false, data: cached.data, error: null });
          return;
        }
        let alive = true;
        setDetailState({ pk, loading: true, data: null, error: null });
        Promise.resolve().then(() => rpc("detail", { pk })).then((result) => {
          if (!alive) return;
          if (result && result.ok) {
            detailCacheRef.current.set(pk, { day: today, data: result.value });
            setDetailState({ pk, loading: false, data: result.value, error: null });
          } else {
            const message = result && result.error ? result.error.message : "request failed";
            setDetailState({ pk, loading: false, data: null, error: message });
          }
        }).catch((error) => {
          if (!alive) return;
          setDetailState({ pk, loading: false, data: null, error: error && error.message ? error.message : String(error) });
        });
        return () => {
          alive = false;
        };
      }, [selectedItem && selectedItem.pk, today, detailTry]);
      React.useEffect(() => {
        previewSeqRef.current += 1;
        setPreviewState(null);
      }, [selectedPk, snapshot]);
      React.useEffect(() => {
        if (highlightPk && highlightPk !== selectedPk) setHighlightPk(null);
      }, [highlightPk, selectedPk]);
      React.useEffect(() => {
        if (!focusTick) return;
        if (!selectedPk || highlightPk !== selectedPk) return;
        if (!selectedItem || selectedItem.pk !== selectedPk) return;
        const timer = window.setTimeout(() => {
          if (!compareRef.current || !compareRef.current.scrollIntoView) return;
          const reduceMotion = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          compareRef.current.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
        }, 70);
        return () => window.clearTimeout(timer);
      }, [focusTick, selectedPk, highlightPk, selectedItem && selectedItem.pk]);
      function refresh() {
        void runFlow("refresh");
      }
      function retrySnapshot() {
        void runFlow("initial");
      }
      function rescanKnowledge() {
        void runFlow("kb");
      }
      function rescanKnowledgeFull() {
        void runFlow("kb-full");
      }
      function selectRow(pk) {
        setSelectedPk(pk);
        setHighlightPk(null);
        setAdjustNotice(false);
        const layout = detailRef.current && detailRef.current.parentElement;
        const stacked = layout ? layout.clientWidth <= STACKED_MAX_WIDTH : typeof window !== "undefined" && window.innerWidth <= STACKED_MAX_WIDTH;
        if (!stacked) return;
        const reduceMotion = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.setTimeout(() => {
          if (detailRef.current && detailRef.current.scrollIntoView) {
            detailRef.current.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
          }
        }, 30);
      }
      function retryDetail() {
        if (selectedPk) detailCacheRef.current.delete(selectedPk);
        setDetailTry((n) => n + 1);
      }
      function loadPreview(docId) {
        const seq = ++previewSeqRef.current;
        setPreviewState({ docId, loading: true, data: null, error: null });
        Promise.resolve().then(() => rpc("kb-preview", { docId })).then((result) => {
          if (seq !== previewSeqRef.current) return;
          if (result && result.ok) {
            setPreviewState({ docId, loading: false, data: result.value, error: null });
          } else {
            setPreviewState({ docId, loading: false, data: null, error: result && result.error ? result.error.message : "request failed" });
          }
        }).catch((error) => {
          if (seq !== previewSeqRef.current) return;
          setPreviewState({ docId, loading: false, data: null, error: error && error.message ? error.message : String(error) });
        });
      }
      function closePreview() {
        previewSeqRef.current += 1;
        setPreviewState(null);
      }
      function viewReminder(rem) {
        const target = items.find((it) => it.pk === rem.officialPk);
        if (!target) return;
        pendingFocusRef.current = null;
        if (!filtered.some((it) => it.pk === target.pk)) {
          pendingFocusRef.current = target.pk;
          setSpecialty("all");
          setRange("all");
          setType("all");
          setQuery("");
          setAdjustNotice(true);
          const index = items.findIndex((it) => it.pk === target.pk);
          setVisibleCount((v) => Math.max(v, index + 1));
        } else {
          setAdjustNotice(false);
          const index = filtered.findIndex((it) => it.pk === target.pk);
          if (index >= visibleCount) setVisibleCount(index + 1);
        }
        setSelectedPk(target.pk);
        setHighlightPk(target.pk);
        setFocusTick((n) => n + 1);
      }
      const header = /* @__PURE__ */ h("header", { className: "su-head" }, /* @__PURE__ */ h("div", { className: "su-head-main" }, /* @__PURE__ */ h("div", { className: "su-kicker" }, t("kicker")), /* @__PURE__ */ h("h1", { className: "su-title" }, t("pageTitle")), /* @__PURE__ */ h("p", { className: "su-lead" }, t("lead"))), /* @__PURE__ */ h("div", { className: "su-head-actions" }, /* @__PURE__ */ h("button", { type: "button", className: "su-btn", onClick: goBack }, "\u2190 ", t("back")), /* @__PURE__ */ h("button", { type: "button", className: "su-btn su-btn-primary", onClick: refresh, disabled: loading }, busy === "refresh" ? t("refreshing") : "\u21BB " + t("refresh"))));
      const boundaryBlock = /* @__PURE__ */ h("div", { className: "su-boundary", role: "note", "aria-label": t("boundaryLabel") }, /* @__PURE__ */ h("span", { className: "su-boundary-label" }, t("boundaryLabel")), /* @__PURE__ */ h("span", null, t("boundaryText")));
      const stageMessage = stageTextFor(t, busy, stage);
      const stageLine = stageMessage ? /* @__PURE__ */ h("div", { className: "su-stage", role: "status", "aria-live": "polite" }, /* @__PURE__ */ h("span", { className: "su-spinner su-spinner-sm", "aria-hidden": "true" }), stageMessage) : null;
      if (!snapshot) {
        return /* @__PURE__ */ h("section", { className: "su-page", "data-plugin-panel": "standard-updates", "aria-busy": loading ? "true" : "false" }, /* @__PURE__ */ h("style", null, CSS), /* @__PURE__ */ h("div", { className: "su-wrap" }, header, boundaryBlock, loading ? /* @__PURE__ */ h(LoadingState, { title: stageMessage || t("loading"), hint: t("loadingHint") }) : /* @__PURE__ */ h(ErrorState, { t, message: loadError, onRetry: retrySnapshot })));
      }
      const warnings = [];
      if (snapshot.stale) {
        let staleReason = snapshot.staleReason;
        if (!staleReason && Array.isArray(snapshot.warnings)) {
          const wildcard = snapshot.warnings.find((w) => w && w.term === "*");
          if (wildcard && wildcard.message) staleReason = wildcard.message;
        }
        warnings.push(t("stale", { time: fmtTime(snapshot.generatedAt) }) + (staleReason ? " " + t("staleReason", { reason: staleReason }) : ""));
      }
      const termWarnings = Array.isArray(snapshot.warnings) ? snapshot.warnings.filter((w) => w && w.term && w.term !== "*") : [];
      if (termWarnings.length > 0) {
        const terms = termWarnings.map((w) => w && w.term ? w.term : t("refresh")).join("\u3001");
        warnings.push(t("partial", { terms }));
      }
      const sourceWarnings = Array.isArray(snapshot.warnings) ? snapshot.warnings.filter((w) => w && !w.term && (w.message || w.code)) : [];
      for (const warning of sourceWarnings) {
        const message = String(warning.message || warning.code);
        if (message && !warnings.includes(message)) warnings.push(message);
      }
      if (loadError) warnings.push(t("refreshFailed", { message: loadError }));
      const kb = snapshot.kb || null;
      const kbByPk = kb && kb.byOfficialPk ? kb.byOfficialPk : {};
      const sourceSummary = (Array.isArray(snapshot.sources) ? snapshot.sources : []).filter((source) => source && typeof source === "object").map((source) => `${sourceLabelFor(t, source.source || source.id)} ${Number(source.count) || 0}`).join(" \xB7 ");
      const visibleGroups = [];
      let remaining = visibleCount;
      for (const g of groups) {
        if (remaining <= 0) break;
        const take = g.items.slice(0, remaining);
        visibleGroups.push({ day: g.day, total: g.items.length, items: take });
        remaining -= take.length;
      }
      const shownCount = Math.min(visibleCount, filtered.length);
      const specialtyChoices = [
        ["all", t("filterAll")],
        ["electrical", t("specialtyElectrical")],
        ["civil", t("specialtyCivil")],
        ["general", t("specialtyGeneral")]
      ];
      const rangeChoices = [["30", t("range30")], ["90", t("range90")], ["365", t("range365")], ["all", t("rangeAll")]];
      const typeChoices = [["all", t("filterAll")], ["new", t("typeNew")], ["revised", t("typeRevised")], ["abolished", t("typeAbolished")]];
      const detailForPanel = selectedItem ? detailState && detailState.pk === selectedItem.pk ? detailState : { pk: selectedItem.pk, loading: true, data: null, error: null } : null;
      return /* @__PURE__ */ h("section", { className: "su-page", "data-plugin-panel": "standard-updates", "aria-busy": loading ? "true" : "false" }, /* @__PURE__ */ h("style", null, CSS), /* @__PURE__ */ h("div", { className: "su-wrap" }, header, stageLine, /* @__PURE__ */ h("div", { className: "su-meta" }, /* @__PURE__ */ h("span", null, t("collectedAt", { time: fmtTime(snapshot.generatedAt) })), /* @__PURE__ */ h("span", null, "\xB7"), sourceSummary ? /* @__PURE__ */ h("span", null, t("sourceSummary", { summary: sourceSummary })) : /* @__PURE__ */ h("span", null, t("sourceLabel")), sourceSummary ? /* @__PURE__ */ h("span", null, "\xB7") : null, /* @__PURE__ */ h("span", null, t("classificationNote"))), boundaryBlock, warnings.map((w, i) => /* @__PURE__ */ h("div", { className: "su-warning", role: "status", key: i }, w)), /* @__PURE__ */ h(
        KbReminderSection,
        {
          t,
          kb,
          busy,
          kbScanError,
          onRescan: rescanKnowledge,
          onFullRescan: rescanKnowledgeFull,
          onViewReminder: viewReminder
        }
      ), adjustNotice ? /* @__PURE__ */ h("div", { className: "su-boundary", role: "status" }, t("kbFocusAdjusted")) : null, /* @__PURE__ */ h("div", { className: "su-stats", role: "group", "aria-label": t("statsAria") }, /* @__PURE__ */ h(StatCard, { kind: "total", value: stats.total, label: t("statTotal") }), /* @__PURE__ */ h(StatCard, { kind: "new", value: stats.new, label: t("statNew") }), /* @__PURE__ */ h(StatCard, { kind: "revised", value: stats.revised, label: t("statRevised") }), /* @__PURE__ */ h(StatCard, { kind: "abolished", value: stats.abolished, label: t("statAbolished") })), /* @__PURE__ */ h("p", { className: "su-stats-note" }, t("statsNote")), /* @__PURE__ */ h("div", { className: "su-filters", role: "group", "aria-label": t("filtersAria") }, /* @__PURE__ */ h("div", { className: "su-filter-row" }, /* @__PURE__ */ h("span", { className: "su-filter-name" }, t("filterSpecialty")), /* @__PURE__ */ h("div", { className: "su-chips", role: "group", "aria-label": t("filterSpecialty") }, specialtyChoices.map(([value, label]) => /* @__PURE__ */ h(Choice, { key: value, active: specialty === value, onClick: () => {
        setSpecialty(value);
        setAdjustNotice(false);
      } }, label)))), /* @__PURE__ */ h("div", { className: "su-filter-row" }, /* @__PURE__ */ h("span", { className: "su-filter-name" }, t("filterRange")), /* @__PURE__ */ h("div", { className: "su-chips", role: "group", "aria-label": t("filterRange") }, rangeChoices.map(([value, label]) => /* @__PURE__ */ h(Choice, { key: value, active: range === value, onClick: () => {
        setRange(value);
        setAdjustNotice(false);
      } }, label))), /* @__PURE__ */ h("span", { className: "su-filter-hint" }, t("rangeBasis"))), /* @__PURE__ */ h("div", { className: "su-filter-row" }, /* @__PURE__ */ h("span", { className: "su-filter-name" }, t("filterType")), /* @__PURE__ */ h("div", { className: "su-chips", role: "group", "aria-label": t("filterType") }, typeChoices.map(([value, label]) => /* @__PURE__ */ h(Choice, { key: value, active: type === value, onClick: () => {
        setType(value);
        setAdjustNotice(false);
      } }, label))), /* @__PURE__ */ h(
        "input",
        {
          type: "search",
          className: "su-search",
          value: query,
          onChange: (event) => {
            setQuery(event.target.value);
            setAdjustNotice(false);
          },
          placeholder: t("searchPlaceholder"),
          "aria-label": t("searchAria")
        }
      ))), /* @__PURE__ */ h("div", { className: "su-results-line", role: "status", "aria-live": "polite" }, /* @__PURE__ */ h("span", null, t("resultCount", { n: filtered.length })), filtered.length > 0 ? /* @__PURE__ */ h("span", null, t("visibleCount", { shown: shownCount, total: filtered.length })) : null, query ? /* @__PURE__ */ h("button", { type: "button", className: "su-link", style: { border: 0, padding: 0, background: "transparent", cursor: "pointer", font: "inherit", fontSize: "inherit" }, onClick: () => {
        setQuery("");
        setAdjustNotice(false);
      } }, t("clearSearch")) : null), /* @__PURE__ */ h("div", { className: "su-layout" }, /* @__PURE__ */ h("div", { className: "su-listcol" }, filtered.length === 0 ? /* @__PURE__ */ h("div", { className: "su-empty", role: "status" }, /* @__PURE__ */ h("strong", null, t("emptyTitle")), /* @__PURE__ */ h("p", null, t("emptyHint"))) : visibleGroups.map((group) => /* @__PURE__ */ h("section", { className: "su-day", key: group.day || "unknown", "aria-label": group.day || t("dateUnknown") }, /* @__PURE__ */ h("div", { className: "su-day-head" }, /* @__PURE__ */ h("h2", { className: "su-day-label" }, group.day || t("dateUnknown")), group.day ? /* @__PURE__ */ h("span", { className: "su-day-weekday" }, weekdayOf(group.day)) : null, /* @__PURE__ */ h("span", { className: "su-day-count" }, t("groupCount", { n: group.total })), /* @__PURE__ */ h("span", { className: "su-day-rule", "aria-hidden": "true" })), /* @__PURE__ */ h("ul", { className: "su-items" }, group.items.map((it) => /* @__PURE__ */ h("li", { key: it.pk }, /* @__PURE__ */ h("button", { type: "button", className: "su-item", "aria-pressed": selectedPk === it.pk ? "true" : "false", onClick: () => selectRow(it.pk) }, /* @__PURE__ */ h("span", { className: "su-item-top" }, /* @__PURE__ */ h("span", { className: "su-code" }, it.code), /* @__PURE__ */ h(ChangeTypeBadge, { type: it.changeType, t }), /* @__PURE__ */ h("span", { className: "su-badge su-badge-src" }, sourceLabelFor(t, it.source)), (it.disciplines || []).map((id) => /* @__PURE__ */ h("span", { key: id, className: "su-badge su-badge-disc" }, disciplineLabel(t, id))), hasVerifiedContent(it.verified) && it.changeType === "revised" ? /* @__PURE__ */ h("span", { className: "su-badge su-badge-verified" }, t("verifiedBadge")) : null, kbByPk[it.pk] && kbByPk[it.pk].oldDocs && kbByPk[it.pk].oldDocs.length > 0 ? /* @__PURE__ */ h("span", { className: "su-badge su-badge-kb" }, t("kbBadgeOld")) : null), /* @__PURE__ */ h("span", { className: "su-item-title" }, it.title), /* @__PURE__ */ h("span", { className: "su-item-meta" }, it.changeType === "abolished" ? /* @__PURE__ */ h("span", null, t("metaRepealed"), " ", fmtDay(it.repealedAt) || fmtDay(it.eventDate) || "\u2014") : /* @__PURE__ */ h("span", null, t("metaFiled"), " ", fmtDay(it.filedAt) || "\u2014"), /* @__PURE__ */ h("span", null, t("metaIssued"), " ", fmtDay(it.issuedAt) || "\u2014"), /* @__PURE__ */ h("span", null, t("metaEffective"), " ", fmtDay(it.effectiveAt) || "\u2014")))))))), filtered.length > shownCount ? /* @__PURE__ */ h("div", { className: "su-load-more" }, /* @__PURE__ */ h("button", { type: "button", className: "su-btn", onClick: () => setVisibleCount((n) => n + 20) }, t("loadMore", { n: filtered.length - shownCount }))) : null), /* @__PURE__ */ h("div", { className: "su-detailcol", ref: detailRef }, /* @__PURE__ */ h(
        DetailPanel,
        {
          item: selectedItem,
          t,
          detailState: detailForPanel,
          onRetryDetail: retryDetail,
          showAllChanges,
          onToggleChanges: () => setShowAllChanges((v) => !v),
          kb,
          preview: previewState,
          onPreviewDoc: loadPreview,
          onClosePreview: closePreview,
          compareRef,
          highlightCompare: !!selectedItem && highlightPk === selectedItem.pk
        }
      ))), /* @__PURE__ */ h("p", { className: "su-footnote" }, t("footnote"))));
    }
    window.__ModuleLoader__.load({
      id: PACKAGE,
      factory(require2) {
        React = require2("react");
        h = React.createElement;
        return {
          inject: ["slots", "locale", "layout", "connection"],
          apply(ctx) {
            ctx.effect(
              () => ctx.locale.register(NS, { zh, en }),
              "standard-updates: dictionaries"
            );
            const t = ctx.locale.bind(NS);
            ctx.slots.inject("main", () => ctx.slots.register({
              name: "main",
              key: PANEL_ID,
              locale: NS,
              inject: () => ({
                rpc: (endpoint, payload, signal) => ctx.connection.rpc.call(RPC_CHANNEL, endpoint, payload, signal),
                goBack: () => ctx.layout.selectPanel(null)
              })
            }, Page));
            ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
              name: "sidebar.panellist",
              id: PANEL_ID,
              order: 20,
              locale: NS,
              label: () => t("panelTitle")
            }, SidebarIcon));
            ctx.effect(() => () => {
              try {
                const info = ctx.layout && ctx.layout.panelInfo ? ctx.layout.panelInfo.getSnapshot() : null;
                if (info && info.activePanelId === PANEL_ID) ctx.layout.selectPanel(null);
              } catch {
              }
            }, "standard-updates: leave own panel on disposal");
          }
        };
      }
    });
  })();
})();
