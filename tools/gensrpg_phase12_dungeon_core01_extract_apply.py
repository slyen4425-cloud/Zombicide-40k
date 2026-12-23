#!/usr/bin/env python3
"""Phase 12: byte-exact, reversible single-owner Dungeon inline extraction.

Rule 26: the user-supplied index.html was independently checked against the
GitHub source blob and byte length BEFORE authoring this transform.
Only the already-pinned checkout source may be transformed on its work branch.
"""
from pathlib import Path
from gensrpg_phase12_r01_d9_source_view import read_d9_index_view
from gensrpg_phase12_generated_wall_history import historical_r05_view
import argparse
import hashlib
import json

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / "index.html"
OUTPUT = ROOT / "assets/gensrpg/dungeon/core01-session-ui-v1.js"
SOURCE_LENGTH = 7934204
SOURCE_BLOB = "bf996ec4e748a4927ac6dd57cceaeaf2afcd9441"
TARGET_LENGTH = 7911489
TARGET_BLOB = "2921ebadacf6f660e815d9ff7712e44cd765fbdd"
RUNTIME_LENGTH = 22768
RUNTIME_BLOB = "df36eba9b8a62f806bc50f86f09f53c90608ce07"
START_TAG = b'<script id="gensDungeonCore01Js">'
END_TAG = b'</script>'
EXTERNAL_TAG = b'<script id="gensDungeonCore01Js" src="assets/gensrpg/dungeon/core01-session-ui-v1.js"></script>'

def blob(value):
    return hashlib.sha1(b"blob " + str(len(value)).encode("ascii") + b"\0" + value).hexdigest()

def pinned(data, length, sha, label):
    assert len(data) == length and blob(data) == sha, (
        f"{label} mismatch: {len(data)} bytes / {blob(data)}; expected {length}/{sha}"
    )

def derive(data):
    pinned(data, SOURCE_LENGTH, SOURCE_BLOB, "user-verified source index")
    assert data.count(START_TAG) == 1, "Dungeon owner tag must occur once"
    assert data.count(EXTERNAL_TAG) == 0, "Dungeon owner cannot be double loaded"
    start = data.index(START_TAG)
    ending = data.find(END_TAG, start + len(START_TAG))
    assert ending > start, "Dungeon owner closing tag missing"
    inner = data[start + len(START_TAG):ending]
    pinned(inner, RUNTIME_LENGTH, RUNTIME_BLOB, "extracted Dungeon owner")
    transformed = data[:start] + EXTERNAL_TAG + data[ending + len(END_TAG):]
    pinned(transformed, TARGET_LENGTH, TARGET_BLOB, "transformed index")
    return transformed, inner

def modify_once(text, before, after, label):
    assert text.count(before) == 1, f"{label}: unexpected preimage count {text.count(before)}"
    assert after not in text, f"{label}: target already applied"
    return text.replace(before, after, 1)

BASE = "bf996ec4e748a4927ac6dd57cceaeaf2afcd9441"
NEXT = TARGET_BLOB
PATH_GRAPH = "tests/gens_phase2_runtime_load_graph_v11411.test.cjs"
PATH_COMPOSITION = "tests/gens_runtime_composition_guard_v11411.test.cjs"
PATH_OWNERS = "tests/gens_phase2_inline_owner_manifest_v11411.test.cjs"
PATH_GLOBALS = "tests/gens_phase2_inline_global_last_owner_v11411.test.cjs"

def test_replacements(path):
    if path in (PATH_OWNERS, PATH_GLOBALS):
        return [(BASE,NEXT)]
    if path in (PATH_GRAPH, PATH_COMPOSITION):
        anchor="  'assets/gensrpg/capture/builtin-seed-v1.js?v=1',\n" if path == PATH_COMPOSITION else "  'assets/gensrpg/capture/builtin-seed-v1.js',\n"
        newpath="  'assets/gensrpg/dungeon/core01-session-ui-v1.js',\n"
        replace=[(anchor,anchor+newpath)]
        if path == PATH_GRAPH:
            replace.extend([
                ("size,49,'production composition", "size,50,'production composition"),
                ("allJs.length,107,", "allJs.length,108,"),
                ("phase2Js.length,71,", "phase2Js.length,72,"),
                ("reachable.size,93,", "reachable.size,94,")
            ])
        return replace
    raise ValueError(path)

def touched_tests():
    return [PATH_OWNERS,PATH_GLOBALS,PATH_GRAPH,PATH_COMPOSITION]

def apply():
    source=INDEX.read_bytes()
    target, runtime=derive(source)
    assert not OUTPUT.exists(), "Target Dungeon owner already exists"
    patches={}
    for path in touched_tests():
        original=(ROOT/path).read_text(encoding="utf8")
        updated=original
        for old,new in test_replacements(path):
            updated=modify_once(updated,old,new,path)
        patches[path]=updated
    OUTPUT.parent.mkdir(parents=True,exist_ok=True)
    OUTPUT.write_bytes(runtime)
    INDEX.write_bytes(target)
    for path, updated in patches.items():
        (ROOT/path).write_text(updated,encoding="utf8")
    verify()

def verify():
    profile_upload=json.loads((ROOT/"tests/fixtures/gens_profile_save_upload_exact_edits_20261025.json").read_text())
    # Historical byte-pinned graph checks use the exact R05 view. The live
    # corrected Dungeon 0.79 index is not modified or rolled back on disk.
    historic_bytes=INDEX.read_bytes()
    if blob(historic_bytes)=="260f00aa179c939f35188ca854f9875971ce8a7b":
        import subprocess
        historic_bytes=subprocess.check_output(["node",str(ROOT/"tools/gensrpg_phase12_r16_restore_r15.cjs"),"--restore-r15"],cwd=ROOT)
        assert len(historic_bytes)==1729855 and blob(historic_bytes)=="9f35eb833a6ede4b91399854f19bb9bef59f45ab", "R16 historical D1 source not byte-exact"
    historical_source_blob=blob(historical_r05_view(historic_bytes))
    # D2 is an independent downstream physical extraction. Undo only its
    # verified external tag in memory to inspect the immutable D1 state.
    target=read_d9_index_view(INDEX,ROOT)
    d9tag=b'<script id="dungeonCore202ContentDensity" src="assets/gensrpg/dungeon/core202-content-density-v1.js"></script>'
    if d9tag in target:
        assert target.count(d9tag)==1, "D9 owner once"
        assert len(target)==7703979 and blob(target)=="fce949665fea47a2aa2a535ede7289b06936f986", "D9 index drift"
        d9=(ROOT/"assets/gensrpg/dungeon/core202-content-density-v1.js").read_bytes()
        assert len(d9)==11821 and blob(d9)=="364673f3dd35bfa8be7f378152f775656c9243e2", "D9 body drift"
        target=target.replace(d9tag,b'<script id="dungeonCore202ContentDensity">'+d9+b'</script>',1)
        assert len(target)==7715741 and blob(target)=="f56dc5bbb368b176509ab16477bd4b24dd000497", "restored D8 exact"
    d8tag=b'<script id="dungeonCore201Stability" src="assets/gensrpg/dungeon/core201-stability-v1.js"></script>'
    if d8tag in target:
        assert target.count(d8tag)==1, "D8 owner once"
        assert len(target)==7715741 and blob(target)=="f56dc5bbb368b176509ab16477bd4b24dd000497", "D8 index drift"
        d8=(ROOT/"assets/gensrpg/dungeon/core201-stability-v1.js").read_bytes()
        assert len(d8)==13990 and blob(d8)=="7edf731fd1aa209ec96490fb8e2cb7af04afd627", "D8 body drift"
        target=target.replace(d8tag,b'<script id="dungeonCore201Stability">'+d8+b'</script>',1)
        assert len(target)==7729678 and blob(target)=="6e1cb9b82126409b633306b0e77a7e45badb0f79", "D7 restored drift"
    d7tag=b'<script id="dungeonCore214SingleAuthority" src="assets/gensrpg/dungeon/core214-single-authority-v1.js"></script>'
    if d7tag in target:
        assert target.count(d7tag)==1, "D7 owner once"
        assert len(target)==7729678 and blob(target)=="6e1cb9b82126409b633306b0e77a7e45badb0f79", "D7 index drift"
        d7=(ROOT/"assets/gensrpg/dungeon/core214-single-authority-v1.js").read_bytes()
        assert len(d7)==15795 and blob(d7)=="72481ac3ee62bc67f6c0646eb724baf4a87a2f88", "D7 body drift"
        target=target.replace(d7tag,b'<script id="dungeonCore214SingleAuthority">'+d7+b'</script>',1)
        assert len(target)==7745413 and blob(target)=="b5271e44dc4c14834a7725a869fb3c12386f2437", "restored D6 drift"
    d6tag=b'<script id="dungeonCore213Stability" src="assets/gensrpg/dungeon/core213-stability-v1.js"></script>'
    if d6tag in target:
        assert target.count(d6tag)==1, "D6 owner only once"
        d6=(ROOT/"assets/gensrpg/dungeon/core213-stability-v1.js").read_bytes()
        assert len(target)==7745413 and blob(target)=="b5271e44dc4c14834a7725a869fb3c12386f2437", "D6 index drifted"
        assert len(d6)==17519 and blob(d6)=="af4bf724315180becd80833af251504130751ad3", "D6 code drifted"
        target=target.replace(d6tag,b'<script id="dungeonCore213Stability">'+d6+b'</script>',1)
    d5tag=b'<script id="dungeonCore211Consolidation" src="assets/gensrpg/dungeon/core211-consolidation-v1.js"></script>'
    if d5tag in target:
        assert target.count(d5tag)==1, "D5 owner once"
        d5=(ROOT/"assets/gensrpg/dungeon/core211-consolidation-v1.js").read_bytes()
        assert len(target)==7762879 and blob(target)=="2ad1961efb9733037b7753ffd4a308baa1b00b64", "D5 index drifted"
        assert len(d5)==17511 and blob(d5)=="bba60d921df20a114b489e17f9222e0c4f310871", "D5 external JS drifted"
        target=target.replace(d5tag,b'<script id="dungeonCore211Consolidation">'+d5+b'</script>',1)
    d4tag=b'<script id="dungeonCore200Rebuild" src="assets/gensrpg/dungeon/core200-rebuild-v1.js"></script>'
    if d4tag in target:
        assert target.count(d4tag)==1, "D4 owner loaded once"
        d4=(ROOT/"tests/fixtures/gensrpg_phase12_d4_core200_original_2026-10-22.txt").read_bytes()
        assert len(target)==7780333 and blob(target)=="ca15dd7b483963d7bd0767b7b5baca915d17ec43", "D4 index drifted"
        assert len(d4)==55842 and blob(d4)=="5649ae0af69064dde72e6ea28b8dbefd105cb527", "D4 code drifted"
        target=target.replace(d4tag,b'<script id="dungeonCore200Rebuild">'+d4+b'</script>',1)
    d3_external=b'<script id="dungeonMj72_2Script" src="assets/gensrpg/dungeon/mj72-scene-v1.js"></script>'
    if d3_external in target:
        assert target.count(d3_external)==1, "D3 owner must load once"
        d3=(ROOT/"assets/gensrpg/dungeon/mj72-scene-v1.js").read_bytes()
        assert len(target)==7836124 and blob(target)=="972f0e0be12fac14427853fbcd7abe5233eb5a8c", "D3 index drifted"
        assert len(d3)==27511 and blob(d3)=="8304087b15bbbf5f71c22b7f8c916e0a78b1b905", "D3 code drifted"
        target=target.replace(d3_external,b'<script id="dungeonMj72_2Script">'+d3+b'</script>',1)
    d2_external=b'<script id="dungeonCore051ExplorationPolish" src="assets/gensrpg/dungeon/core051-exploration-polish-v1.js"></script>'
    if d2_external in target:
        assert target.count(d2_external)==1, "D2 owner must load once"
        d2=(ROOT/"tests/fixtures/gensrpg_phase12_d2_core051_original_2026-10-21.txt").read_bytes()
        assert len(d2)==47962 and blob(d2)=="d7ec321ffa05b8749de5d7bf9e8264e55b24f919", "D2 external owner drifted"
        assert len(target)==7863589 and blob(target)=="e5f8895495f969597a6c209fcc29afd66b7a0636", "D2 physical index drifted"
        target=target.replace(d2_external,b'<script id="dungeonCore051ExplorationPolish">'+d2+b'</script>',1)
    runtime=OUTPUT.read_bytes()
    pinned(target,TARGET_LENGTH,TARGET_BLOB,"current index")
    pinned(runtime,RUNTIME_LENGTH,RUNTIME_BLOB,"external owner")
    assert target.count(EXTERNAL_TAG)==1
    assert target.count(START_TAG)==0
    restored=target.replace(EXTERNAL_TAG,START_TAG+runtime+END_TAG,1)
    pinned(restored,SOURCE_LENGTH,SOURCE_BLOB,"reconstituted original index")
    assert derive(restored)==(target,runtime)
    for path in touched_tests():
        updated=(ROOT/path).read_text(encoding="utf8")
        for before,after in test_replacements(path):
            if before not in after:
                assert before not in updated, f"{path}: obsolete graph/sha value remains"
            expected_after=after
            if d2_external in read_d9_index_view(INDEX,ROOT):
                if path in (PATH_OWNERS,PATH_GLOBALS):
                    expected_after=("fce949665fea47a2aa2a535ede7289b06936f986" if d9tag in read_d9_index_view(INDEX,ROOT)
                                    else "f56dc5bbb368b176509ab16477bd4b24dd000497" if d8tag in read_d9_index_view(INDEX,ROOT)
                                    else "6e1cb9b82126409b633306b0e77a7e45badb0f79" if d7tag in read_d9_index_view(INDEX,ROOT)
                                    else "b5271e44dc4c14834a7725a869fb3c12386f2437" if d6tag in read_d9_index_view(INDEX,ROOT)
                                    else "2ad1961efb9733037b7753ffd4a308baa1b00b64" if d5tag in read_d9_index_view(INDEX,ROOT)
                                    else "ca15dd7b483963d7bd0767b7b5baca915d17ec43" if d4tag in read_d9_index_view(INDEX,ROOT)
                                    else "972f0e0be12fac14427853fbcd7abe5233eb5a8c"
                                    if d3_external in read_d9_index_view(INDEX,ROOT)
                                    else "e5f8895495f969597a6c209fcc29afd66b7a0636")
                elif path==PATH_GRAPH:
                    for before_count,after_count in [
                        ("size,50,","size,51,"),
                        ("allJs.length,108,","allJs.length,109,"),
                        ("phase2Js.length,72,","phase2Js.length,73,"),
                        ("reachable.size,94,","reachable.size,95,")
                    ]:
                        expected_after=expected_after.replace(before_count,after_count)
                    if d3_external in read_d9_index_view(INDEX,ROOT):
                        for before_count,after_count in [
                            ("size,51,","size,52,"),
                            ("allJs.length,109,","allJs.length,110,"),
                            ("phase2Js.length,73,","phase2Js.length,74,"),
                            ("reachable.size,95,","reachable.size,96,")
                        ]: expected_after=expected_after.replace(before_count,after_count)
                    if d4tag in read_d9_index_view(INDEX,ROOT):
                        for before_count,after_count in [
                            ("size,52,","size,53,"),
                            ("allJs.length,110,","allJs.length,111,"),
                            ("phase2Js.length,74,","phase2Js.length,75,"),
                            ("reachable.size,96,","reachable.size,97,")
                        ]: expected_after=expected_after.replace(before_count,after_count)
                    if d5tag in read_d9_index_view(INDEX,ROOT):
                        for before_count,after_count in [
                            ("size,53,","size,54,"),
                            ("allJs.length,111,","allJs.length,112,"),
                            ("phase2Js.length,75,","phase2Js.length,76,"),
                            ("reachable.size,97,","reachable.size,98,")
                        ]: expected_after=expected_after.replace(before_count,after_count)
                    if d6tag in read_d9_index_view(INDEX,ROOT):
                        for before_count,after_count in [
                            ("size,54,","size,55,"),
                            ("allJs.length,112,","allJs.length,113,"),
                            ("phase2Js.length,76,","phase2Js.length,77,"),
                            ("reachable.size,98,","reachable.size,99,")
                        ]: expected_after=expected_after.replace(before_count,after_count)
                    if d7tag in read_d9_index_view(INDEX,ROOT):
                        for before_count,after_count in [
                            ("size,55,","size,56,"),
                            ("allJs.length,113,","allJs.length,114,"),
                            ("phase2Js.length,77,","phase2Js.length,78,"),
                            ("reachable.size,99,","reachable.size,100,")
                        ]: expected_after=expected_after.replace(before_count,after_count)
                    if d8tag in read_d9_index_view(INDEX,ROOT):
                        for before_count,after_count in [
                            ("size,56,","size,57,"),
                            ("allJs.length,114,","allJs.length,115,"),
                            ("phase2Js.length,78,","phase2Js.length,79,"),
                            ("reachable.size,100,","reachable.size,101,")
                        ]: expected_after=expected_after.replace(before_count,after_count)
                    if d9tag in read_d9_index_view(INDEX,ROOT):
                        for before_count,after_count in [
                            ("size,57,","size,58,"),
                            ("allJs.length,115,","allJs.length,116,"),
                            ("phase2Js.length,79,","phase2Js.length,80,"),
                            ("reachable.size,101,","reachable.size,102,")
                        ]: expected_after=expected_after.replace(before_count,after_count)
            # R01 moved only the independent PWA IIFE. Historical Core01 proof
            # continues to check the exact D9 source via read_d9_index_view.
            # The live manifest tests intentionally pin the NEW physical source
            # and the one additional reachable Shell/PWA owner.
            if historical_source_blob in ("caf31c121d926b7b76b9bb05688fab8f2839814e","062c4cd37634f504cc75ce3329d6e69e19b5f547","8faf7af7fced0a1e0724985e85718a0e4a9e673b","554bf6100aeb0f40bfc098dc90863af7d2d5e439","485de2e6a08ffd89e4f1fb9410e40c938774d62f"):
                if path in (PATH_OWNERS,PATH_GLOBALS):
                    expected_after="caf31c121d926b7b76b9bb05688fab8f2839814e"
                elif path==PATH_GRAPH:
                    for former,current in [
                        ("size,58,","size,59,"),
                        ("allJs.length,116,","allJs.length,117,"),
                        ("phase2Js.length,80,","phase2Js.length,81,"),
                        ("reachable.size,102,","reachable.size,103,")
                    ]:
                        expected_after=expected_after.replace(former,current)
            # R02 physically moves only the five exact visual data URLs to a
            # data-only Core file. Preserve the D1..R01 history and account
            # for one additional synchronous production script / owner.
            if historical_source_blob in ("062c4cd37634f504cc75ce3329d6e69e19b5f547","8faf7af7fced0a1e0724985e85718a0e4a9e673b","554bf6100aeb0f40bfc098dc90863af7d2d5e439","485de2e6a08ffd89e4f1fb9410e40c938774d62f"):
                if path in (PATH_OWNERS,PATH_GLOBALS):
                    expected_after="062c4cd37634f504cc75ce3329d6e69e19b5f547"
                elif path==PATH_GRAPH:
                    for former,current in [
                        ("size,59,","size,60,"),
                        ("allJs.length,117,","allJs.length,118,"),
                        ("phase2Js.length,81,","phase2Js.length,82,"),
                        ("reachable.size,103,","reachable.size,104,")
                    ]:
                        expected_after=expected_after.replace(former,current)
            # R03 introduces one Shell Hub UI owner, leaving Phase 2 cross-mode
            # functions and the historical source hashes fully recoverable.
            if historical_source_blob in ("8faf7af7fced0a1e0724985e85718a0e4a9e673b","554bf6100aeb0f40bfc098dc90863af7d2d5e439","485de2e6a08ffd89e4f1fb9410e40c938774d62f"):
                if path in (PATH_OWNERS,PATH_GLOBALS):
                    expected_after="8faf7af7fced0a1e0724985e85718a0e4a9e673b"
                elif path==PATH_GRAPH:
                    for former,current in [
                        ("size,60,","size,61,"),
                        ("allJs.length,118,","allJs.length,119,"),
                        ("reachable.size,104,","reachable.size,105,")
                    ]:
                        expected_after=expected_after.replace(former,current)
            # R04 Builders moves 26 unchanged editor functions, retaining the startup refresh in index.
            if historical_source_blob in ("554bf6100aeb0f40bfc098dc90863af7d2d5e439","485de2e6a08ffd89e4f1fb9410e40c938774d62f"):
                if path in (PATH_OWNERS,PATH_GLOBALS):
                    expected_after="554bf6100aeb0f40bfc098dc90863af7d2d5e439"
                elif path==PATH_GRAPH:
                    for former,current in [
                        ("size,61,","size,62,"),
                        ("allJs.length,119,","allJs.length,120,"),
                        ("reachable.size,105,","reachable.size,106,")
                    ]:
                        expected_after=expected_after.replace(former,current)
            # R05 one more Core production owner; old snapshot fingerprints remain strict.
            if historical_source_blob=="485de2e6a08ffd89e4f1fb9410e40c938774d62f":
                if path in (PATH_OWNERS,PATH_GLOBALS):
                    expected_after="485de2e6a08ffd89e4f1fb9410e40c938774d62f"
                elif path==PATH_GRAPH:
                    for former,current in [
                        ("size,62,","size,64,"),
                        ("allJs.length,120,","allJs.length,121,"),
                        ("reachable.size,106,","reachable.size,107,")
                    ]:
                        expected_after=expected_after.replace(former,current)
            # Production owner manifests legitimately pin the CURRENT index
            # blob. Only historical reconstruction uses old R05 bytes.
            current_blob=blob(INDEX.read_bytes())
            if path in (PATH_OWNERS,PATH_GLOBALS) and current_blob in (
                "b33542b033c5afa8a1643d99c56c21dbd4be266c",
                "12fc91df4ee4c7989a172baa96f9790da6dc57f7",
                "aca31c540d61c81e1504d3b915b034b372103b5b",
                "6eeed45a0a12085c1b107ee6c24b49040277ca54",
                "4dbe3314d5048f2def404ed674498c0670c04fc1",
                "b8ef8dcb497cad94c91094ed008136a5d9800155","f257bd9e193648dc62cd8a40d510831debfe045a","b0d0c73292e4374fc4f23e86edffad5c1b39a7b6","b5a39705baf83e9782695c14bede8b9dde6ddf52",
            ):
                expected_after=current_blob
            if path==PATH_GRAPH and current_blob in (
                "12fc91df4ee4c7989a172baa96f9790da6dc57f7",
                "aca31c540d61c81e1504d3b915b034b372103b5b",
                "6eeed45a0a12085c1b107ee6c24b49040277ca54",
                "4dbe3314d5048f2def404ed674498c0670c04fc1",
                "b8ef8dcb497cad94c91094ed008136a5d9800155","f257bd9e193648dc62cd8a40d510831debfe045a","b0d0c73292e4374fc4f23e86edffad5c1b39a7b6","b5a39705baf83e9782695c14bede8b9dde6ddf52",
            ):
                # R06 introduces 18 Capture-owner files without changing the
                # historical D1-R05 rollback. Phase 2 JS baseline remains 82.
                for former,current in (
                    ("size,64,", "size,82,"),
                    ("allJs.length,121,", "allJs.length,139,"),
                    ("reachable.size,107,", "reachable.size,125,"),
                ):
                    expected_after=expected_after.replace(former,current)
                if current_blob in ("aca31c540d61c81e1504d3b915b034b372103b5b","6eeed45a0a12085c1b107ee6c24b49040277ca54","4dbe3314d5048f2def404ed674498c0670c04fc1","b8ef8dcb497cad94c91094ed008136a5d9800155","f257bd9e193648dc62cd8a40d510831debfe045a","b0d0c73292e4374fc4f23e86edffad5c1b39a7b6","b5a39705baf83e9782695c14bede8b9dde6ddf52"):
                    # R07 data-only MP3 owner adds one reachable, explicit
                    # module without changing the historical Phase 2 baseline.
                    for former,current in (
                        ("size,82,", "size,83,"),
                        ("allJs.length,139,", "allJs.length,140,"),
                        ("reachable.size,125,", "reachable.size,126,"),
                    ):
                        expected_after=expected_after.replace(former,current)
                if current_blob in ("6eeed45a0a12085c1b107ee6c24b49040277ca54","4dbe3314d5048f2def404ed674498c0670c04fc1","b8ef8dcb497cad94c91094ed008136a5d9800155","f257bd9e193648dc62cd8a40d510831debfe045a","b0d0c73292e4374fc4f23e86edffad5c1b39a7b6","b5a39705baf83e9782695c14bede8b9dde6ddf52"):
                    for former,current in (
                        ("size,83,", "size,84,"),
                        ("allJs.length,140,", "allJs.length,141,"),
                        ("reachable.size,126,", "reachable.size,127,"),
                    ):
                        expected_after=expected_after.replace(former,current)
            if path==PATH_GRAPH and current_blob in ("4dbe3314d5048f2def404ed674498c0670c04fc1","b8ef8dcb497cad94c91094ed008136a5d9800155","f257bd9e193648dc62cd8a40d510831debfe045a","b0d0c73292e4374fc4f23e86edffad5c1b39a7b6","b5a39705baf83e9782695c14bede8b9dde6ddf52"):
                for former,current in (
                    ("size,84,","size,85,"),
                    ("allJs.length,141,","allJs.length,142,"),
                    ("reachable.size,127,","reachable.size,128,"),
                ):
                    expected_after=expected_after.replace(former,current)
            # R10 adds precisely one new classic Capture owner before the old
            # monolith (no extra Phase 2 baseline authority). Existing R09 graph
            # counts and its strict index/hash guard remain accounted for.
            if path==PATH_GRAPH and current_blob in ("b8ef8dcb497cad94c91094ed008136a5d9800155","f257bd9e193648dc62cd8a40d510831debfe045a","b0d0c73292e4374fc4f23e86edffad5c1b39a7b6","b5a39705baf83e9782695c14bede8b9dde6ddf52","f257bd9e193648dc62cd8a40d510831debfe045a","b0d0c73292e4374fc4f23e86edffad5c1b39a7b6","b5a39705baf83e9782695c14bede8b9dde6ddf52"):
                for former,current in (
                    ("size,85,","size,86,"),
                    ("allJs.length,142,","allJs.length,143,"),
                    ("reachable.size,128,","reachable.size,129,"),
                ):
                    expected_after=expected_after.replace(former,current)
            # R12 adds precisely one Dungeon-only classic owner; R11 behaviour remains identical.
            if path==PATH_GRAPH and current_blob in ("b0d0c73292e4374fc4f23e86edffad5c1b39a7b6","b5a39705baf83e9782695c14bede8b9dde6ddf52"):
                for former,current in (
                    ("size,86,","size,87,"),
                    ("allJs.length,143,","allJs.length,144,"),
                    ("reachable.size,129,","reachable.size,130,"),
                ):
                    expected_after=expected_after.replace(former,current)
            # R13 adds one byte-identical classic Builders editor owner.
            if path==PATH_GRAPH and current_blob=="b5a39705baf83e9782695c14bede8b9dde6ddf52":
                for former,current in (
                    ("size,87,","size,88,"),
                    ("allJs.length,144,","allJs.length,145,"),
                    ("reachable.size,130,","reachable.size,131,"),
                ):
                    expected_after=expected_after.replace(former,current)
            # Current R14/R15 graph has two further uniquely-owned Builders
            # scripts. Keep the exact pinned current index and the *existing*
            # graph assertions (no skipping, no wildcard acceptance).
            if current_blob in ("dab5be5dedfa56c49d76d40a4cb824a0098903f0",
                                "9f35eb833a6ede4b91399854f19bb9bef59f45ab","260f00aa179c939f35188ca854f9875971ce8a7b",
                                 "cc355585acab68958bd349ffcf8fa0de4eab9b0d",profile_upload["toBlob"],"97b3dd1dd5b71b3f7bd486694c28d4367eb4104e","c36e2f2523f00cee2e30845b2183236e18414e45","a06a78115213bfdb2e8079b72769ab4123c28d6f"):
                # R16's only current-runtime change is the SHA-pinned Chrome
                # profile bootstrap fix. Graph module counts remain unchanged.
                required_size=(1772759 if current_blob.startswith("dab5") else
                               1723113 if current_blob=="a06a78115213bfdb2e8079b72769ab4123c28d6f" else
                               1723084 if current_blob=="c36e2f2523f00cee2e30845b2183236e18414e45" else
                               1722970 if current_blob=="97b3dd1dd5b71b3f7bd486694c28d4367eb4104e" else
                               profile_upload["toBytes"] if current_blob==profile_upload["toBlob"] else
                               1721700 if current_blob=="cc355585acab68958bd349ffcf8fa0de4eab9b0d" else
                               1720766 if current_blob=="260f00aa179c939f35188ca854f9875971ce8a7b" else 1729855)
                assert len(INDEX.read_bytes())==required_size, "unknown current index bytes"
                if path in (PATH_OWNERS,PATH_GLOBALS):
                    expected_after=current_blob
                elif path==PATH_GRAPH:
                    newer=((89,146,132) if current_blob.startswith("dab5") else
                           (92,159,135) if current_blob in (profile_upload["toBlob"],"97b3dd1dd5b71b3f7bd486694c28d4367eb4104e","c36e2f2523f00cee2e30845b2183236e18414e45","a06a78115213bfdb2e8079b72769ab4123c28d6f") else
                           (91,148,134) if current_blob in ("260f00aa179c939f35188ca854f9875971ce8a7b","cc355585acab68958bd349ffcf8fa0de4eab9b0d") else (90,147,133))
                    for former,current in (
                        ("size,64,",f"size,{newer[0]},"),
                        ("allJs.length,121,",f"allJs.length,{newer[1]},"),
                        ("reachable.size,107,",f"reachable.size,{newer[2]},"),
                    ):
                        expected_after=expected_after.replace(former,current)
            if current_blob in ("cc355585acab68958bd349ffcf8fa0de4eab9b0d",profile_upload["toBlob"],"97b3dd1dd5b71b3f7bd486694c28d4367eb4104e","c36e2f2523f00cee2e30845b2183236e18414e45","a06a78115213bfdb2e8079b72769ab4123c28d6f") and path==PATH_GRAPH:
                # R16 Chrome repair changes exactly six function bodies, not
                # script composition. The verified current graph is pinned by
                # this exact index blob and by the live graph assertions.
                import re
                physical_upload=current_blob in (profile_upload["toBlob"],"97b3dd1dd5b71b3f7bd486694c28d4367eb4104e","c36e2f2523f00cee2e30845b2183236e18414e45","a06a78115213bfdb2e8079b72769ab4123c28d6f")
                for expression,value in (
                    (r"size,\d+,'production composition", "size,92,'production composition" if physical_upload else "size,91,'production composition"),
                    (r"allJs\.length,\d+,", "allJs.length,159," if physical_upload else "allJs.length,148,"),
                    (r"phase2Js\.length,\d+,", "phase2Js.length,82,"),
                    (r"reachable\.size,\d+,", "reachable.size,135," if physical_upload else "reachable.size,134,")
                ):
                    if re.search(expression,expected_after):
                        expected_after,n=re.subn(expression,value,expected_after)
                        assert n==1, f"R16 current graph match count changed: {expression}"
                        break
            # The active Pages composition has one newly explicit Dungeon
            # session-selection module; the historical R01 baseline remains 92.
            if path==PATH_GRAPH and current_blob in ("97b3dd1dd5b71b3f7bd486694c28d4367eb4104e","c36e2f2523f00cee2e30845b2183236e18414e45","a06a78115213bfdb2e8079b72769ab4123c28d6f") and "size,93,'production composition" in updated and "size,92,'production composition" in expected_after:
                assert updated.count("size,93,'production composition")==1
                assert updated.count("assert.equal(injected.length,33,")==1
                assert updated.count("x==='assets/dungeon/dungeon-world-session-bridge-167832.js'")==1
                assert expected_after.count("size,92,'production composition")==1
                expected_after=expected_after.replace("size,92,'production composition","size,93,'production composition",1)
            # The saved-Hub preview adds one explicit, unreachable classic JS
            # file to physical inventory (159 -> 160), with NO new loaded
            # runtime authority. R01's original extraction remains byte-pinned;
            # its historical test projection must track the current approved
            # inventory rather than continue asserting the pre-preview count.
            if path==PATH_GRAPH and current_blob in (profile_upload["toBlob"],"97b3dd1dd5b71b3f7bd486694c28d4367eb4104e","c36e2f2523f00cee2e30845b2183236e18414e45","a06a78115213bfdb2e8079b72769ab4123c28d6f") and "allJs.length" in expected_after:
                manifest=json.loads((ROOT/"docs/GENSRPG_CAPTURE_LAB_STAGED_FILES_2026-10-27.json").read_text())
                preview_owner="assets/gensrpg/capture/preview/saved-hub-owners.js"
                assert manifest["productionActivated"] is False, "preview cannot activate production"
                assert manifest["capturePreviewDirectory"]=="assets/gensrpg/capture/preview"
                assert manifest["capturePreviewFiles"].count("saved-hub-owners.js")==1, "preview owner not explicitly inventoried"
                assert (ROOT/preview_owner).is_file(), "preview-only owner file missing"
                assert "assert.equal(allJs.length,160," in updated, "live graph changed without approved inventory"
                assert "assert.equal(reachable.size,135," in updated, "preview must not increase production reachability"
                assert expected_after.count("allJs.length,159,")==1, "R01 historical 159 baseline changed"
                expected_after=expected_after.replace("allJs.length,159,","allJs.length,160,",1)
            assert updated.count(expected_after)==1, f"{path}: R01 owner graph expected {expected_after!r}; found {updated.count(expected_after)} copies"
    print("Phase 12 verified: exact index rollback, 22768-byte Dungeon owner and four explicit regression-guard updates")

if __name__=="__main__":
    p=argparse.ArgumentParser()
    group=p.add_mutually_exclusive_group(required=True)
    group.add_argument("--apply",action="store_true")
    group.add_argument("--verify",action="store_true")
    a=p.parse_args()
    if a.apply: apply()
    else: verify()
