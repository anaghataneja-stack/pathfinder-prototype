// pfcheck: runs one Pathfinder conversation in goflow (RapidPro's flow engine) and prints, one JSON object per line:
//
//	{"event": {...}}             every engine event (messages, webhook calls, fields, groups, language, errors)
//	{"path": {"flow": "...", "nodes": [...]}}  the nodes each flow run passed through, in order (for coverage)
//
// With -inspect it instead prints goflow's own checks of every flow in the assets: {"issues": {"flow": "...", "list": [...]}}.
//
// Build: copy this folder into a goflow checkout as cmd/pfcheck, then  go build -o pfcheck ./cmd/pfcheck
// Used by flows/goflow-check.mjs.
package main

import (
	"bufio"
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"net/http"
	"os"
	"time"

	"github.com/nyaruka/gocommon/i18n"
	"github.com/nyaruka/goflow/assets"
	"github.com/nyaruka/goflow/assets/static"
	"github.com/nyaruka/goflow/core"
	"github.com/nyaruka/goflow/core/events"
	"github.com/nyaruka/goflow/envs"
	"github.com/nyaruka/goflow/flows"
	"github.com/nyaruka/goflow/flows/engine"
	"github.com/nyaruka/goflow/flows/resumes"
	"github.com/nyaruka/goflow/flows/triggers"
	"github.com/nyaruka/goflow/services/webhooks"
	"github.com/nyaruka/goflow/utils"
)

func out(key string, v any) {
	b, _ := json.Marshal(map[string]any{key: v})
	fmt.Println(string(b))
}

func fail(err error) { fmt.Fprintln(os.Stderr, "pfcheck:", err); os.Exit(2) }

func main() {
	var msg, lang, contactPath string
	var inspect bool
	flag.StringVar(&msg, "msg", "", "message that starts the flow (as a keyword or catch-all trigger would)")
	flag.StringVar(&lang, "lang", "eng", "contact's starting language")
	flag.StringVar(&contactPath, "contact", "", "contact JSON file")
	flag.BoolVar(&inspect, "inspect", false, "print goflow's checks of every flow and exit")
	flag.Parse()
	args := flag.Args()
	if len(args) < 1 || (!inspect && len(args) < 2) {
		fail(fmt.Errorf("usage: pfcheck [-lang hau] [-msg text] [-contact file] <assets.json> <flow uuid>  |  pfcheck -inspect <assets.json>"))
	}
	ctx := context.Background()
	data, err := os.ReadFile(args[0])
	if err != nil {
		fail(err)
	}
	source, err := static.NewSource(data)
	if err != nil {
		fail(err)
	}
	sa, err := engine.NewSessionAssets(envs.NewBuilder().Build(), source, nil)
	if err != nil {
		fail(err)
	}

	if inspect {
		var list struct {
			Flows []struct {
				UUID string `json:"uuid"`
			} `json:"flows"`
		}
		if err := json.Unmarshal(data, &list); err != nil {
			fail(err)
		}
		for _, ref := range list.Flows {
			f, err := sa.Flows().Get(assets.FlowUUID(ref.UUID))
			if err != nil {
				fail(err)
			}
			out("issues", map[string]any{"flow": f.Name(), "list": f.Inspect(sa).Issues})
		}
		return
	}

	flow, err := sa.Flows().Get(assets.FlowUUID(args[1]))
	if err != nil {
		fail(err)
	}
	contactJSON := []byte(`{"uuid":"ba96bf7f-bc2a-4873-a7c7-254d1927c4e3","name":"Test","status":"active","created_on":"2026-12-01T12:00:00Z","urns":["tel:+2348000000000"]}`)
	if contactPath != "" {
		if contactJSON, err = os.ReadFile(contactPath); err != nil {
			fail(err)
		}
	}
	contact, err := core.ReadContact(sa, contactJSON, assets.PanicOnMissing)
	if err != nil {
		fail(err)
	}
	contact.SetLanguage(i18n.Language(lang))

	// All four Pathfinder languages are allowed, as in a workspace with them enabled in its settings
	la, _ := time.LoadLocation("Africa/Lagos")
	env := envs.NewBuilder().WithTimezone(la).WithAllowedLanguages("eng", "pcm", "hau", "yor").Build()
	eng := engine.NewBuilder().WithHTTPClient(http.DefaultClient).
		WithWebhookServiceFactory(webhooks.NewServiceFactory(map[string]string{"User-Agent": "pathfinder-goflow-check"}, nil)).Build()

	newMsg := func(text string) *events.MsgReceived {
		return events.NewMsgReceived(core.NewMsgIn(contact.URNs()[0].Identity(), nil, text, []utils.Attachment{}, "", nil), "")
	}
	var trigger flows.Trigger
	if msg != "" {
		trigger = triggers.NewBuilder(flow.Reference(false)).MsgReceived(newMsg(msg)).Build()
	} else {
		trigger = triggers.NewBuilder(flow.Reference(false)).Manual().Build()
	}
	session, sprint, err := eng.NewSession(ctx, sa, env, contact, trigger, nil)
	if err != nil {
		fail(err)
	}
	for _, e := range sprint.Events() {
		out("event", e)
	}

	in := bufio.NewScanner(os.Stdin)
	for session.Status() == flows.SessionStatusWaiting && in.Scan() {
		sprint, err := session.Resume(ctx, resumes.NewMsg(newMsg(in.Text())))
		if err != nil {
			fail(err)
		}
		for _, e := range sprint.Events() {
			out("event", e)
		}
	}
	out("status", string(session.Status()))
	for _, run := range session.Runs() {
		nodes := []string{}
		for _, s := range run.Path() {
			nodes = append(nodes, string(s.NodeUUID()))
		}
		out("path", map[string]any{"flow": run.Flow().Name(), "nodes": nodes})
	}
}
