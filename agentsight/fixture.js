// SQLite query results from the PR 149 test fixture, upstream MIT license in LICENSE-AGENTSIGHT.txt.
const fixture = {
  "abc00000-0000-0000-0000-000000000abc": {
    "header": [
      1700000,
      1900000
    ],
    "composer": {
      "composerId": "abc00000-0000-0000-0000-000000000abc",
      "modelConfig": {
        "modelName": "claude-sonnet-4-6",
        "maxMode": false
      },
      "workspaceIdentifier": {
        "uri": {
          "fsPath": "/work/repo"
        }
      }
    },
    "bubbles": [
      {
        "inputTokens": 100,
        "outputTokens": 40
      },
      {
        "inputTokens": 0,
        "outputTokens": 0
      }
    ]
  },
  "def00000-0000-0000-0000-000000000def": {
    "header": [
      1750000,
      null
    ],
    "composer": null,
    "bubbles": [
      {
        "inputTokens": 7,
        "outputTokens": 3
      }
    ]
  },
  "aaa00000-0000-0000-0000-000000000aaa": {
    "header": [
      1600000,
      1650000
    ],
    "composer": {
      "composerId": "aaa00000-0000-0000-0000-000000000aaa",
      "modelConfig": {
        "modelName": "default",
        "maxMode": false
      }
    },
    "bubbles": []
  },
  "bbb00000-0000-0000-0000-000000000bbb": {
    "header": null,
    "composer": {
      "composerId": "bbb00000-0000-0000-0000-000000000bbb",
      "modelConfig": {
        "modelName": "claude-4.6-sonnet-medium-thinking",
        "maxMode": false
      }
    },
    "bubbles": []
  }
};
